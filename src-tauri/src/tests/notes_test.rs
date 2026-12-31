use std::fs;
use tempfile::TempDir;

fn write_note(dir: &TempDir, name: &str) -> std::path::PathBuf {
    let path = dir.path().join(name);
    fs::write(&path, "---\nid: abc\ntitle: Test\n---\n").unwrap();
    path
}

#[test]
fn delete_note_removes_file() {
    let dir = TempDir::new().unwrap();
    let path = write_note(&dir, "note.md");
    assert!(path.exists());

    fs::remove_file(&path).unwrap();
    assert!(!path.exists());
}

#[test]
fn collect_notes_is_recursive_and_reports_folders() {
    let dir = TempDir::new().unwrap();
    write_note(&dir, "root.md");
    fs::create_dir_all(dir.path().join("work/2026")).unwrap();
    write_note(&dir, "work/2026/plan.md");

    let notes = crate::commands::notes::collect_notes(dir.path()).unwrap();
    let mut folders: Vec<&str> = notes.iter().map(|n| n.folder.as_str()).collect();
    folders.sort();

    assert_eq!(folders, vec!["", "work/2026"]);
}
