use std::fs;
use tempfile::TempDir;

use crate::folders;

pub fn vault_with(folders: &[&str], files: &[&str]) -> TempDir {
    let dir = TempDir::new().unwrap();
    for folder in folders {
        fs::create_dir_all(dir.path().join(folder)).unwrap();
    }
    for file in files {
        let path = dir.path().join(file);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, file).unwrap();
    }
    dir
}

#[test]
fn list_includes_empty_folders_and_skips_hidden_ones() {
    let vault = vault_with(&["b/empty", "a", ".vault", "b/.cache"], &["a/n.md"]);

    assert_eq!(folders::list(vault.path()).unwrap(), vec!["a", "b", "b/empty"]);
}

#[test]
fn resolve_rejects_paths_that_leave_the_vault() {
    let vault = vault_with(&["a"], &[]);
    for bad in ["..", "a/../..", "/etc", ".vault", "a//b", "a\\b", "C:"] {
        assert!(folders::resolve_inside(vault.path(), bad).is_err(), "{bad}");
    }
}

#[cfg(unix)]
#[test]
fn resolve_rejects_symlinked_folders() {
    let vault = vault_with(&[], &[]);
    let outside = TempDir::new().unwrap();
    std::os::unix::fs::symlink(outside.path(), vault.path().join("out")).unwrap();

    assert!(folders::resolve_inside(vault.path(), "out").is_err());
    assert!(folders::create(vault.path(), "out/new").is_err());
}

#[test]
fn create_rejects_invalid_and_case_colliding_names() {
    let vault = vault_with(&["Work"], &[]);

    for bad in ["work", "WORK", ".secret", "a:b", "trailing.", "CON", " "] {
        assert!(folders::create(vault.path(), bad).is_err(), "{bad}");
    }
    folders::create(vault.path(), "Work/2026").unwrap();
    assert!(vault.path().join("Work/2026").is_dir());
}

#[test]
fn relocate_allows_a_case_only_rename() {
    let vault = vault_with(&[], &["work/n.md"]);

    folders::relocate(vault.path(), "work", "Work", &[]).unwrap();

    assert_eq!(folders::list(vault.path()).unwrap(), vec!["Work"]);
}

#[test]
fn relocate_refuses_itself_and_existing_destinations() {
    let vault = vault_with(&["b/A"], &["a/n.md"]);

    assert!(folders::relocate(vault.path(), "a", "a/inner", &[]).is_err());
    assert!(folders::relocate(vault.path(), "a", "b/a", &[]).is_err());
    assert!(folders::relocate(vault.path(), "a", "B", &[]).is_err());
    assert!(vault.path().join("a/n.md").exists());

    folders::relocate(vault.path(), "a", "b/a2", &[]).unwrap();
    assert!(vault.path().join("b/a2/n.md").exists());
}

#[test]
fn relocate_refuses_a_folder_holding_a_registered_vault() {
    let vault = vault_with(&["a/nested"], &[]);
    let registered = [vault.path().to_path_buf(), vault.path().join("a/nested")];

    assert!(folders::relocate(vault.path(), "a", "b", &registered).is_err());
    assert!(folders::delete(vault.path(), "a", &registered).is_err());
    assert!(vault.path().join("a/nested").is_dir());
}

#[test]
fn inspect_counts_notes_and_other_files() {
    let vault = vault_with(&[], &["a/n.md", "a/b/m.md", "a/image.png", "a/.hidden/x.md"]);

    let stats = folders::inspect(vault.path(), "a").unwrap();

    assert_eq!(stats, folders::FolderStats { note_count: 2, other_file_count: 2 });
}
