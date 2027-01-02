//! Keeps `[[Title]]` links pointing at a renamed note.

use std::fs;
use std::path::Path;

use crate::commands::notes::collect_notes;
use crate::indexer;

/// Rewrites links to `old` in every note, and returns the paths of the files that changed.
///
/// Nothing changes when another note also has the old title, since links still resolve to it.
pub fn rename_links(root: &Path, note_path: &Path, old: &str, new: &str) -> Result<Vec<String>, String> {
    let (old, new) = (old.trim(), new.trim());
    if old.is_empty() || old == new {
        return Ok(Vec::new());
    }
    if new.is_empty() || new.contains([']', '\n']) {
        return Err(format!("Links not updated: \"{new}\" cannot be used in a link."));
    }

    let others: Vec<String> = collect_notes(root)
        .map_err(|e| e.to_string())?
        .into_iter()
        .filter(|note| Path::new(&note.path) != note_path)
        .map(|note| note.title.to_lowercase())
        .collect();
    if others.contains(&old.to_lowercase()) {
        return Ok(Vec::new());
    }
    if others.contains(&new.to_lowercase()) {
        return Err(format!("Links not updated: another note is titled \"{new}\"."));
    }

    let mut changed = Vec::new();
    for path in indexer::walk_md_files(root) {
        let Ok(content) = fs::read_to_string(&path) else { continue };
        if let Some(updated) = rewrite(&content, old, new) {
            fs::write(&path, updated).map_err(|e| e.to_string())?;
            changed.push(path.to_string_lossy().to_string());
        }
    }
    Ok(changed)
}

/// `content` with links to `old` pointing at `new`, or None when it has no such link.
/// Only link titles in the body change; frontmatter and code are left alone.
pub fn rewrite(content: &str, old: &str, new: &str) -> Option<String> {
    let (head, body) = content.split_at(body_start(content));
    let old = old.to_lowercase();
    let new = escape(new);

    let mut out = head.to_string();
    let mut prose = String::new();
    let mut fence: Option<(char, usize)> = None;
    let mut changed = false;

    for line in body.split_inclusive('\n') {
        let marker = fence_marker(line);
        match fence {
            Some((ch, len)) => {
                out.push_str(line);
                if marker.is_some_and(|(c, n, bare)| c == ch && n >= len && bare) {
                    fence = None;
                }
            }
            None => match marker {
                Some((ch, len, _)) => {
                    changed |= rewrite_prose(&prose, &old, &new, &mut out);
                    prose.clear();
                    out.push_str(line);
                    fence = Some((ch, len));
                }
                None => prose.push_str(line),
            },
        }
    }
    changed |= rewrite_prose(&prose, &old, &new, &mut out);

    changed.then_some(out)
}

/// Byte offset of the body: past the closing `---` of the frontmatter, if there is one.
fn body_start(content: &str) -> usize {
    let mut lines = content.split_inclusive('\n');
    let Some(first) = lines.next().filter(|line| line.trim_end() == "---") else { return 0 };

    let mut offset = first.len();
    for line in lines {
        offset += line.len();
        if line.trim_end() == "---" {
            return offset;
        }
    }
    0
}

/// A code fence on `line`: its character, its length and whether nothing follows it.
fn fence_marker(line: &str) -> Option<(char, usize, bool)> {
    // Fences can sit inside quotes and list items.
    let text = line.trim_start_matches([' ', '\t', '>', '-', '*', '+']);
    let ch = text.chars().next().filter(|c| matches!(c, '`' | '~'))?;
    let len = text.chars().take_while(|c| *c == ch).count();
    let rest = text[len..].trim();
    // Backticks later on the line make it inline code instead.
    (len >= 3 && !(ch == '`' && rest.contains('`'))).then_some((ch, len, rest.is_empty()))
}

/// Appends `text` to `out` with its links rewritten, skipping inline code.
fn rewrite_prose(text: &str, old: &str, new: &str, out: &mut String) -> bool {
    let mut changed = false;
    let mut rest = text;

    while let Some(at) = rest.find(['\\', '`', '[']) {
        out.push_str(&rest[..at]);
        rest = &rest[at..];

        let skip = if rest.starts_with('\\') {
            1 + rest[1..].chars().next().map_or(0, char::len_utf8)
        } else if rest.starts_with('`') {
            code_span_len(rest)
        } else if let Some(title) = link_title(rest).filter(|t| unescape(t).trim().to_lowercase() == old) {
            out.push_str("[[");
            out.push_str(new);
            out.push_str("]]");
            rest = &rest[title.len() + 4..];
            changed = true;
            continue;
        } else {
            1
        };

        out.push_str(&rest[..skip]);
        rest = &rest[skip..];
    }

    out.push_str(rest);
    changed
}

/// Length of the code span opening `text`, or of its backticks alone when it is never closed.
fn code_span_len(text: &str) -> usize {
    let ticks = |s: &str| s.len() - s.trim_start_matches('`').len();
    let open = ticks(text);
    let mut pos = open;

    while let Some(found) = text[pos..].find('`') {
        let start = pos + found;
        // A span cannot cross a paragraph break.
        if text[pos..start].contains("\n\n") {
            break;
        }
        let len = ticks(&text[start..]);
        if len == open {
            return start + len;
        }
        pos = start + len;
    }
    open
}

/// The raw title of a link opening `text`.
fn link_title(text: &str) -> Option<&str> {
    let inner = text.strip_prefix("[[")?;
    let end = inner.find([']', '\n'])?;
    (end > 0 && inner[end..].starts_with("]]")).then(|| &inner[..end])
}

/// Resolves Markdown backslash escapes.
fn unescape(title: &str) -> String {
    let mut out = String::with_capacity(title.len());
    let mut chars = title.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\\' && chars.peek().is_some_and(char::is_ascii_punctuation) {
            continue;
        }
        out.push(c);
    }
    out
}

/// Escapes what Markdown would otherwise read as formatting.
fn escape(title: &str) -> String {
    let chars: Vec<char> = title.chars().collect();
    let mut out = String::with_capacity(title.len());
    for (i, &c) in chars.iter().enumerate() {
        // An underscore inside a word is literal, as in snake_case.
        let in_word = c == '_'
            && i > 0
            && chars[i - 1].is_alphanumeric()
            && chars.get(i + 1).is_some_and(|next| next.is_alphanumeric());
        if matches!(c, '\\' | '`' | '*' | '_' | '~' | '<' | '&' | '|') && !in_word {
            out.push('\\');
        }
        out.push(c);
    }
    out
}
