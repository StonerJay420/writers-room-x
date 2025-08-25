"""Markdown chunking utilities.

Split long markdown documents into overlapping chunks based on a target token
count. The current implementation uses word count as a proxy for tokens.
"""

from typing import Dict, List


def chunk_markdown(text: str, max_tokens: int = 900, stride: int = 200) -> List[Dict]:
    """Chunk a markdown document into overlapping windows.

    The function iterates over lines of the input text, accumulating words
    until the approximate token count reaches `max_tokens`. Each chunk
    includes metadata about its original line range and a synthetic chunk ID.

    :param text: The markdown content to split.
    :param max_tokens: Maximum approximate tokens per chunk.
    :param stride: Overlap between consecutive chunks measured in words.
    :return: A list of dicts with keys `chunk_id`, `start_line`, `end_line`, `text`.
    """
    lines = text.splitlines()
    chunks: List[Dict] = []
    current_chunk: List[str] = []
    current_tokens = 0
    start_line = 0
    chunk_counter = 0

    def flush(end_line_idx: int):
        nonlocal current_chunk, current_tokens, start_line, chunk_counter
        if not current_chunk:
            return
        chunk_id = f"chunk_{chunk_counter:04d}"
        chunks.append(
            {
                "chunk_id": chunk_id,
                "start_line": start_line + 1,  # 1-based lines
                "end_line": end_line_idx + 1,
                "text": "\n".join(current_chunk),
            }
        )
        chunk_counter += 1
        current_chunk = []
        current_tokens = 0

    for idx, line in enumerate(lines):
        words = line.split()
        if current_tokens + len(words) > max_tokens and current_chunk:
            flush(idx - 1)
            # apply stride: back up by stride words worth of lines
            # For simplicity, we ignore stride across lines and simply overlap by a fixed number of lines
            overlap_lines = max(1, stride // 10)  # approximate 10 tokens per line
            start_line = max(0, idx - overlap_lines)
            current_chunk = []
            current_tokens = 0
        if not current_chunk:
            start_line = idx
        current_chunk.append(line)
        current_tokens += len(words)
    # flush remaining
    flush(len(lines) - 1)
    return chunks