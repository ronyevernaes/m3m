//! Moving a note or a folder from one vault to another. Everything is checked
//! before anything moves, so a move happens completely or not at all.

use std::collections::HashSet;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};

use crate::folders::{
    ensure_free, ensure_no_vault_inside, existing_folder, inspect, note_file_name, resolve_inside,
};
use crate::frontmatter;
use crate::indexer::walk_md_files;

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", content = "path", rename_all = "lowercase")]
pub enum Item {
    /// Absolute path of a note.
    Note(PathBuf),
    /// Vault-relative path of a folder.
    Folder(String),
}

pub struct Destination<'a> {
    pub root: &'a Path,
    pub folder: &'a str,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MovedNote {
    pub path: String,
    pub id: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MovePlan {
    pub notes: Vec<MovedNote>,
    pub other_file_count: usize,
    /// Reasons the move is blocked; empty when it can go ahead.
    pub conflicts: Vec<String>,
}

struct Prepared {
    source: PathBuf,
    target: PathBuf,
    plan: MovePlan,
}

pub fn check(root: &Path, item: &Item, destination: &Destination, vaults: &[PathBuf]) -> Result<MovePlan> {
    prepare(root, item, destination, vaults).map(|p| p.plan)
}

/// Moves the item and returns its new path.
pub fn run(root: &Path, item: &Item, destination: &Destination, vaults: &[PathBuf]) -> Result<PathBuf> {
    let Prepared { source, target, plan } = prepare(root, item, destination, vaults)?;
    if !plan.conflicts.is_empty() {
        bail!("{}", plan.conflicts.join(". "));
    }
    move_entry(&source, &target)?;
    Ok(target)
}

fn prepare(root: &Path, item: &Item, destination: &Destination, vaults: &[PathBuf]) -> Result<Prepared> {
    if !destination.root.is_dir() {
        bail!("The destination vault is unavailable");
    }
    if fs::canonicalize(root)? == fs::canonicalize(destination.root)? {
        bail!("The note is already in that vault");
    }
    let folder = resolve_inside(destination.root, destination.folder)?;
    if !folder.is_dir() {
        bail!("Folder not found: {}", destination.folder);
    }

    let mut conflicts = Vec::new();
    let (source, files, other_file_count) = match item {
        Item::Note(path) => {
            note_file_name(root, path)?;
            (path.clone(), vec![path.clone()], 0)
        }
        Item::Folder(relative) => {
            let path = existing_folder(root, relative)?;
            if let Err(e) = ensure_no_vault_inside(&path, vaults) {
                conflicts.push(e.to_string());
            }
            let others = inspect(root, relative)?.other_file_count;
            (path.clone(), walk_md_files(&path), others)
        }
    };

    let target = folder.join(source.file_name().context("Missing name")?);
    if let Err(e) = ensure_free(&target, None) {
        conflicts.push(format!("{e} in the destination"));
    }

    let notes: Vec<MovedNote> = files
        .iter()
        .map(|path| MovedNote {
            path: path.to_string_lossy().to_string(),
            id: note_id(path),
        })
        .collect();

    let duplicates = duplicate_ids(destination.root, &source, &notes)?;
    if duplicates > 0 {
        conflicts.push(format!(
            "The destination already has {duplicates} of these notes (same id)"
        ));
    }

    Ok(Prepared {
        source,
        target,
        plan: MovePlan { notes, other_file_count, conflicts },
    })
}

fn note_id(path: &Path) -> String {
    fs::read_to_string(path)
        .map(|content| frontmatter::parse(&content).frontmatter.id)
        .unwrap_or_default()
}

/// How many of the moved ids the destination vault already holds.
fn duplicate_ids(destination: &Path, source: &Path, notes: &[MovedNote]) -> Result<usize> {
    let ids: HashSet<&str> = notes
        .iter()
        .map(|n| n.id.as_str())
        .filter(|id| !id.is_empty())
        .collect();
    // The source vault may sit inside the destination: do not match against itself.
    let source = fs::canonicalize(source)?;
    let taken: HashSet<String> = walk_md_files(destination)
        .iter()
        .filter(|path| !fs::canonicalize(path).is_ok_and(|p| p.starts_with(&source)))
        .map(|path| note_id(path))
        .collect();
    Ok(ids.iter().filter(|id| taken.contains(**id)).count())
}

/// Renames, falling back to copy and delete across filesystems.
fn move_entry(source: &Path, target: &Path) -> Result<()> {
    match fs::rename(source, target) {
        Ok(()) => Ok(()),
        Err(e) if is_cross_device(&e) => copy_then_delete(source, target),
        Err(e) => Err(e).context("Could not move"),
    }
}

fn is_cross_device(error: &io::Error) -> bool {
    // EXDEV on Unix, ERROR_NOT_SAME_DEVICE on Windows.
    let code = if cfg!(windows) { 17 } else { 18 };
    error.raw_os_error() == Some(code)
}

/// Copies into a hidden staging folder next to `target`, verifies the copy, puts
/// it in place and only then deletes the source.
pub fn copy_then_delete(source: &Path, target: &Path) -> Result<()> {
    let staging = target
        .parent()
        .context("Missing destination folder")?
        .join(format!(".m3m-moving-{}", ulid::Ulid::new()));
    fs::create_dir(&staging).context("Could not write to the destination")?;

    let staged = staging.join(target.file_name().context("Missing name")?);
    let copied = copy_tree(source, &staged)
        .and_then(|()| verify_copy(source, &staged))
        .and_then(|()| fs::rename(&staged, target));
    let _ = fs::remove_dir_all(&staging);
    copied.context("Could not copy to the destination; nothing was moved")?;

    let removed = if fs::symlink_metadata(source)?.is_dir() {
        fs::remove_dir_all(source)
    } else {
        fs::remove_file(source)
    };
    removed.context("Copied to the destination, but the original could not be fully removed")
}

fn copy_tree(source: &Path, target: &Path) -> io::Result<()> {
    let file_type = fs::symlink_metadata(source)?.file_type();
    if file_type.is_symlink() {
        copy_symlink(source, target)
    } else if file_type.is_dir() {
        fs::create_dir(target)?;
        for entry in fs::read_dir(source)? {
            let entry = entry?;
            copy_tree(&entry.path(), &target.join(entry.file_name()))?;
        }
        Ok(())
    } else if file_type.is_file() {
        fs::copy(source, target).map(|_| ())
    } else {
        Err(io::Error::other(format!("unsupported file: {}", source.display())))
    }
}

#[cfg(unix)]
fn copy_symlink(source: &Path, target: &Path) -> io::Result<()> {
    std::os::unix::fs::symlink(fs::read_link(source)?, target)
}

#[cfg(windows)]
fn copy_symlink(source: &Path, target: &Path) -> io::Result<()> {
    let link = fs::read_link(source)?;
    if source.is_dir() {
        std::os::windows::fs::symlink_dir(link, target)
    } else {
        std::os::windows::fs::symlink_file(link, target)
    }
}

fn verify_copy(source: &Path, copy: &Path) -> io::Result<()> {
    let file_type = fs::symlink_metadata(source)?.file_type();
    let matches = if file_type.is_symlink() {
        fs::read_link(source)? == fs::read_link(copy)?
    } else if file_type.is_dir() {
        let entries = fs::read_dir(source)?.collect::<io::Result<Vec<_>>>()?;
        for entry in &entries {
            verify_copy(&entry.path(), &copy.join(entry.file_name()))?;
        }
        entries.len() == fs::read_dir(copy)?.count()
    } else {
        file_hash(source)? == file_hash(copy)?
    };
    if matches {
        Ok(())
    } else {
        Err(io::Error::other(format!("copy differs: {}", source.display())))
    }
}

fn file_hash(path: &Path) -> io::Result<Vec<u8>> {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    io::copy(&mut fs::File::open(path)?, &mut hasher)?;
    Ok(hasher.finalize().to_vec())
}
