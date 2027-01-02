use std::fs;

use tempfile::TempDir;

use crate::wikilinks::{rename_links, rewrite};

#[test]
fn rewrites_matching_links_only() {
    let content = "see [[Old]], [[ old ]] and [[Older]]\n";
    assert_eq!(
        rewrite(content, "Old", "New").as_deref(),
        Some("see [[New]], [[New]] and [[Older]]\n"),
    );
    assert_eq!(rewrite("[[Older]] [Old] Old", "Old", "New"), None);
}

#[test]
fn leaves_frontmatter_and_code_alone() {
    let content = "---\nsummary: '[[Old]]'\n---\n`[[Old]]` [[Old]]\n\n```md\n[[Old]]\n```\n> ~~~\n> [[Old]]\n> ~~~\n[[Old]]\n";
    let expected = "---\nsummary: '[[Old]]'\n---\n`[[Old]]` [[New]]\n\n```md\n[[Old]]\n```\n> ~~~\n> [[Old]]\n> ~~~\n[[New]]\n";
    assert_eq!(rewrite(content, "Old", "New").as_deref(), Some(expected));
}

#[test]
fn unclosed_backticks_do_not_hide_links() {
    assert_eq!(rewrite("a ` b [[Old]]", "Old", "New").as_deref(), Some("a ` b [[New]]"));
}

#[test]
fn handles_markdown_escapes() {
    assert_eq!(rewrite(r"[[my\_old\*]]", "my_old*", "a*b").as_deref(), Some(r"[[a\*b]]"));
    assert_eq!(rewrite("[[Old]]", "Old", "snake_case").as_deref(), Some("[[snake_case]]"));
}

fn vault(notes: &[(&str, &str, &str)]) -> TempDir {
    let dir = TempDir::new().unwrap();
    for (file, title, body) in notes {
        let path = dir.path().join(file);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, format!("---\ntitle: {title}\ncustom: kept\n---\n{body}\n")).unwrap();
    }
    dir
}

#[test]
fn rewrites_across_the_vault() {
    let dir = vault(&[("new.md", "New", "self [[Old]]"), ("sub/a.md", "A", "[[Old]]"), ("b.md", "B", "none")]);
    let mut changed = rename_links(dir.path(), &dir.path().join("new.md"), "Old", "New").unwrap();
    changed.sort();

    assert_eq!(changed.len(), 2);
    assert_eq!(
        fs::read_to_string(dir.path().join("sub/a.md")).unwrap(),
        "---\ntitle: A\ncustom: kept\n---\n[[New]]\n",
    );
}

#[test]
fn keeps_links_that_still_resolve_elsewhere() {
    let dir = vault(&[("new.md", "New", ""), ("other.md", "old", ""), ("a.md", "A", "[[Old]]")]);
    let changed = rename_links(dir.path(), &dir.path().join("new.md"), "Old", "New").unwrap();
    assert!(changed.is_empty());
}

#[test]
fn rejects_titles_that_links_cannot_name() {
    let dir = vault(&[("new.md", "Taken", ""), ("other.md", "Taken", ""), ("a.md", "A", "[[Old]]")]);
    let note = dir.path().join("new.md");
    assert!(rename_links(dir.path(), &note, "Old", "Taken").is_err());
    assert!(rename_links(dir.path(), &note, "Old", "a]b").is_err());
    assert!(fs::read_to_string(dir.path().join("a.md")).unwrap().contains("[[Old]]"));
}
