use std::fs;
use std::path::PathBuf;

use super::folders_test::vault_with;
use crate::vault_move::{self, Destination, Item};

fn to_root(root: &std::path::Path) -> Destination<'_> {
    Destination { root, folder: "" }
}

#[test]
fn folder_moves_with_all_its_files() {
    let source = vault_with(&["a/empty"], &["a/n.md", "a/img.png", "a/.hidden/x"]);
    let target = vault_with(&["inbox"], &[]);
    let destination = Destination { root: target.path(), folder: "inbox" };

    vault_move::run(source.path(), &Item::Folder("a".into()), &destination, &[]).unwrap();

    for file in ["inbox/a/n.md", "inbox/a/img.png", "inbox/a/.hidden/x", "inbox/a/empty"] {
        assert!(target.path().join(file).exists(), "{file}");
    }
    assert!(!source.path().join("a").exists());
}

#[test]
fn conflicts_are_reported_and_nothing_moves() {
    let source = vault_with(&[], &[]);
    let target = vault_with(&[], &[]);
    fs::create_dir(source.path().join("a")).unwrap();
    fs::write(source.path().join("a/n.md"), "---\nid: same\n---\n").unwrap();
    fs::create_dir(target.path().join("A")).unwrap();
    fs::write(target.path().join("other.md"), "---\nid: same\n---\n").unwrap();
    let item = Item::Folder("a".into());
    let registered = [source.path().join("a")];

    let plan = vault_move::check(source.path(), &item, &to_root(target.path()), &registered).unwrap();
    assert_eq!(plan.conflicts.len(), 3, "{:?}", plan.conflicts);
    assert!(vault_move::run(source.path(), &item, &to_root(target.path()), &[]).is_err());
    assert!(source.path().join("a/n.md").exists());
    assert!(!target.path().join("A/n.md").exists());
}

#[test]
fn unavailable_and_identical_destinations_are_refused() {
    let source = vault_with(&[], &["n.md"]);
    let item = Item::Note(source.path().join("n.md"));
    let missing = PathBuf::from("/nonexistent/vault");

    assert!(vault_move::run(source.path(), &item, &to_root(&missing), &[]).is_err());
    assert!(vault_move::run(source.path(), &item, &to_root(source.path()), &[]).is_err());
    assert!(source.path().join("n.md").exists());
}

#[test]
fn note_can_move_from_a_nested_vault_to_its_parent() {
    let outer = vault_with(&["inner"], &[]);
    let inner = outer.path().join("inner");
    fs::write(inner.join("n.md"), "---\nid: one\n---\n").unwrap();

    let item = Item::Note(inner.join("n.md"));
    vault_move::run(&inner, &item, &to_root(outer.path()), &[]).unwrap();

    assert!(outer.path().join("n.md").exists());
}

#[test]
fn copy_then_delete_moves_a_tree() {
    let source = vault_with(&[], &["a/n.md", "a/b/data.bin"]);
    let target = vault_with(&[], &[]);

    vault_move::copy_then_delete(&source.path().join("a"), &target.path().join("a")).unwrap();

    assert_eq!(fs::read_to_string(target.path().join("a/b/data.bin")).unwrap(), "a/b/data.bin");
    assert!(!source.path().join("a").exists());
    assert_eq!(fs::read_dir(target.path()).unwrap().count(), 1, "staging left behind");
}

#[cfg(unix)]
#[test]
fn failed_copy_keeps_the_source_and_leaves_nothing_behind() {
    use std::os::unix::fs::PermissionsExt;

    let source = vault_with(&[], &["a/n.md", "a/locked.md"]);
    let target = vault_with(&[], &[]);
    let locked = source.path().join("a/locked.md");
    fs::set_permissions(&locked, fs::Permissions::from_mode(0o000)).unwrap();

    let result = vault_move::copy_then_delete(&source.path().join("a"), &target.path().join("a"));
    fs::set_permissions(&locked, fs::Permissions::from_mode(0o644)).unwrap();

    assert!(result.is_err());
    assert!(source.path().join("a/n.md").exists() && locked.exists());
    assert_eq!(fs::read_dir(target.path()).unwrap().count(), 0);
}

#[test]
fn item_matches_the_shape_the_frontend_sends() {
    let note: Item = serde_json::from_str(r#"{"kind":"note","path":"/v/n.md"}"#).unwrap();
    let folder: Item = serde_json::from_str(r#"{"kind":"folder","path":"a/b"}"#).unwrap();

    assert!(matches!(note, Item::Note(p) if p == PathBuf::from("/v/n.md")));
    assert!(matches!(folder, Item::Folder(p) if p == "a/b"));
}
