class DuplicateHandler:
    """Handles duplicate detection and resolution strategies."""

    def __init__(self):
        self.similarity_threshold = 0.8

    def calculate_similarity(self, str1: str, str2: str) -> float:
        """Calculate similarity between two strings."""
        return SequenceMatcher(None, str1.lower(), str2.lower()).ratio()

    def extract_core_title(self, filename: str) -> str:
        """Extract core title from filename, removing common patterns."""
        # Remove file extension
        core = Path(filename).stem

        # Remove common patterns
        patterns_to_remove = [
            r"\[.*?\]",  # Remove [tags]
            r"\(.*?\)",  # Remove (tags)
            r"- \d{4}",  # Remove - year
            r"by\s+[^-]+",  # Remove 'by Author'
            r"for dummies",  # Remove 'for dummies'
            r"(audiobook|e-book|ebook)",  # Remove format indicators
        ]

        for pattern in patterns_to_remove:
            core = re.sub(pattern, "", core, flags=re.IGNORECASE)

        # Clean up extra spaces and special characters
        core = re.sub(r"[^\w\s]", " ", core)
        core = re.sub(r"\s+", " ", core).strip()

        return core

    def find_similar_files(self, target_path: Path, search_dir: Path) -> List[Path]:
        """Find files similar to target in the search directory."""
        if not search_dir.exists():
            return []

        target_core = self.extract_core_title(target_path.name)
        similar_files = []

        for item in search_dir.rglob("*"):
            if item.is_file() and item != target_path:
                item_core = self.extract_core_title(item.name)
                similarity = self.calculate_similarity(target_core, item_core)

                if similarity >= self.similarity_threshold:
                    similar_files.append(item)

        return similar_files

    def get_file_hash(self, file_path: Path) -> str:
        """Calculate MD5 hash of a file."""
        if not file_path.is_file():
            return ""

        hash_md5 = hashlib.md5()
        try:
            with open(file_path, "rb") as f:
                for chunk in iter(lambda: f.read(4096), b""):
                    hash_md5.update(chunk)
            return hash_md5.hexdigest()
        except Exception:
            return ""
