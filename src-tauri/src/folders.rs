use std::fs;
use std::path::{Path, PathBuf};

use anyhow::{bail, Context, Result};
use serde::Serialize;

use crate::indexer::{is_hidden_name, walk_md_files};

/// Every visible folder of the vault, including empty ones, as sorted
/// vault-relative `/`-separated paths.
pub fn list(root: &Path) -> std::io::Result<Vec<String>> {
    fs::read_dir(root)?;
    let mut out = Vec::new();
    collect(root, "", &mut out);
    out.sort();
    Ok(out)
}

fn collect(dir: &Path, prefix: &str, out: &mut Vec<String>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let is_dir = entry.file_type().is_ok_and(|t| t.is_dir());
        if !is_dir || is_hidden_name(&entry.file_name()) {
            continue;
        }
        let relative = format!("{prefix}{}", entry.file_name().to_string_lossy());
        collect(&entry.path(), &format!("{relative}/"), out);
        out.push(relative);
    }
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FolderStats {
    pub note_count: usize,
    pub other_file_count: usize,
}

/// The absolute path of a vault folder. Rejects anything that could leave the
/// vault: absolute paths, `..`, hidden names and symlinks. `""` is the root.
pub fn resolve_inside(root: &Path, relative: &str) -> Result<PathBuf> {
    let mut path = root.to_path_buf();
    if relative.is_empty() {
        return Ok(path);
    }
    for part in relative.split('/') {
        if part.is_empty() || part.starts_with('.') || part.contains('\\') || part.contains(':') {
            bail!("Invalid folder path: {relative}");
        }
        path.push(part);
        if path.symlink_metadata().is_ok_and(|m| m.is_symlink()) {
            bail!("Symlinked folders are not supported: {relative}");
        }
    }
    Ok(path)
}

/// Rejects names that are hidden or not portable across filesystems.
pub fn validate_name(name: &str) -> Result<()> {
    const RESERVED: &[&str] = &[
        "con", "prn", "aux", "nul", "com1", "com2", "com3", "com4", "com5", "com6", "com7",
        "com8", "com9", "lpt1", "lpt2", "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9",
    ];
    let stem = name.split('.').next().unwrap_or_default().to_lowercase();
    let is_invalid = name.trim().is_empty()
        || name.len() > 255
        || name.starts_with('.')
        || name.starts_with(' ')
        || name.ends_with('.')
        || name.ends_with(' ')
        || name.chars().any(|c| c.is_control() || r#"/\<>:"|?*"#.contains(c))
        || RESERVED.contains(&stem.as_str());
    if is_invalid {
        bail!("Invalid name: {name}");
    }
    Ok(())
}

/// Fails if `target` is taken, ignoring case. `source` is the entry being renamed,
/// which may differ from `target` by case only.
pub fn ensure_free(target: &Path, source: Option<&Path>) -> Result<()> {
    let parent = target.parent().context("Missing parent folder")?;
    let name = lowercase_name(target)?;
    let renamed = source
        .filter(|s| s.parent() == target.parent())
        .and_then(Path::file_name);
    let is_case_change = renamed.is_some_and(|n| n.to_string_lossy().to_lowercase() == name);

    let taken = fs::read_dir(parent)?.flatten().any(|entry| {
        Some(entry.file_name().as_os_str()) != renamed
            && entry.file_name().to_string_lossy().to_lowercase() == name
    });
    // The second check covers filesystems that also fold Unicode forms.
    if taken || (!is_case_change && target.symlink_metadata().is_ok()) {
        bail!("\"{}\" already exists", target.file_name().unwrap_or_default().to_string_lossy());
    }
    Ok(())
}

fn lowercase_name(path: &Path) -> Result<String> {
    let name = path.file_name().context("Missing name")?;
    Ok(name.to_string_lossy().to_lowercase())
}

/// Fails if a registered vault is at or below `folder`, as moving it would break
/// the registry.
pub fn ensure_no_vault_inside(folder: &Path, vaults: &[PathBuf]) -> Result<()> {
    let folder = fs::canonicalize(folder)?;
    let has_vault = vaults
        .iter()
        .filter_map(|v| fs::canonicalize(v).ok())
        .any(|v| v.starts_with(&folder));
    if has_vault {
        bail!("This folder contains a registered vault and cannot be changed");
    }
    Ok(())
}

/// An existing, non-root vault folder.
pub fn existing_folder(root: &Path, relative: &str) -> Result<PathBuf> {
    let path = resolve_inside(root, relative)?;
    if relative.is_empty() || !path.is_dir() {
        bail!("Folder not found: {relative}");
    }
    Ok(path)
}

pub fn create(root: &Path, relative: &str) -> Result<()> {
    let path = resolve_inside(root, relative)?;
    validate_name(relative.rsplit('/').next().unwrap_or_default())?;
    ensure_free(&path, None)?;
    fs::create_dir(&path).context("Could not create the folder")
}

/// Renames or moves a folder within the vault.
pub fn relocate(root: &Path, from: &str, to: &str, vaults: &[PathBuf]) -> Result<()> {
    let source = existing_folder(root, from)?;
    if from == to {
        return Ok(());
    }
    if to.to_lowercase().starts_with(&format!("{}/", from.to_lowercase())) {
        bail!("A folder cannot be moved into itself");
    }
    let target = resolve_inside(root, to)?;
    let new_name = to.rsplit('/').next().unwrap_or_default();
    if from.rsplit('/').next() != Some(new_name) {
        validate_name(new_name)?;
    }
    ensure_no_vault_inside(&source, vaults)?;
    ensure_free(&target, Some(&source))?;
    fs::rename(&source, &target).context("Could not move the folder")
}

/// Moves a folder and everything in it to the OS trash.
pub fn delete(root: &Path, relative: &str, vaults: &[PathBuf]) -> Result<()> {
    let path = existing_folder(root, relative)?;
    ensure_no_vault_inside(&path, vaults)?;

    #[allow(unused_mut)]
    let mut context = trash::TrashContext::default();
    // The default asks Finder, which prompts for automation access.
    #[cfg(target_os = "macos")]
    {
        use trash::macos::{DeleteMethod, TrashContextExtMacos};
        context.set_delete_method(DeleteMethod::NsFileManager);
    }
    context.delete(&path).context("Could not move the folder to the trash")
}

/// Counts everything that deleting or moving a folder would take with it.
pub fn inspect(root: &Path, relative: &str) -> Result<FolderStats> {
    let folder = existing_folder(root, relative)?;
    let notes = walk_md_files(&folder).len();
    Ok(FolderStats {
        note_count: notes,
        other_file_count: count_files(&folder).saturating_sub(notes),
    })
}

fn count_files(dir: &Path) -> usize {
    let Ok(entries) = fs::read_dir(dir) else { return 0 };
    entries
        .flatten()
        .map(|entry| match entry.file_type() {
            Ok(t) if t.is_dir() => count_files(&entry.path()),
            _ => 1,
        })
        .sum()
}

/// Moves a note into another folder of the vault, keeping its file name.
pub fn move_note(root: &Path, note: &Path, folder: &str) -> Result<PathBuf> {
    let file_name = note_file_name(root, note)?;
    let destination = resolve_inside(root, folder)?;
    if !destination.is_dir() {
        bail!("Folder not found: {folder}");
    }
    let target = destination.join(file_name);
    if target == note {
        return Ok(target);
    }
    ensure_free(&target, Some(note))?;
    fs::rename(note, &target).context("Could not move the note")?;
    Ok(target)
}

/// Checks that `note` is a markdown file in a visible folder of the vault and
/// returns its file name.
pub fn note_file_name(root: &Path, note: &Path) -> Result<std::ffi::OsString> {
    let relative = note.strip_prefix(root).context("The note is outside the vault")?;
    let folder = relative
        .parent()
        .into_iter()
        .flat_map(Path::iter)
        .map(|part| part.to_string_lossy())
        .collect::<Vec<_>>()
        .join("/");
    resolve_inside(root, &folder)?;
    let is_markdown = note.extension().is_some_and(|e| e == "md");
    match note.file_name() {
        Some(name) if is_markdown && note.is_file() => Ok(name.to_os_string()),
        _ => bail!("Note not found: {}", note.display()),
    }
}
