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
