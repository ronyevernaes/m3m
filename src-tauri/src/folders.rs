use std::fs;
use std::path::Path;

use crate::indexer::is_hidden_name;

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
