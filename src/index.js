function decodeQuotedPrintable(input) {
  return input
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
}

function decodeBody(partText, headersBlock) {
  let text = partText;
  if (/Content-Transfer-Encoding:\s*quoted-printable/i.test(headersBlock)) {
    text = decodeQuotedPrintable(text);
  } else if (/Content-Transfer-Encoding:\s*base64/i.test(headersBlock)) {
    try {
      text = atob(text.replace(/\s+/g, ""));
    } catch {
      // Keep raw if malformed base64
    }
  }
  return text;
}

function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function extractPlainText(rawText) {
  const boundaryMatch = rawText.match(/boundary="?([^"\r\n;]+)"?/i);

  if (boundaryMatch) {
    const boundary = boundaryMatch[1];
    const parts = rawText.split(new RegExp(`--${escapeRegExp(boundary)}(?:--)?`));

    let plainFallback = "";
    let htmlFallback = "";

    for (const part of parts) {
      const splitIdx = part.search(/\r?\n\r?\n/);
      if (splitIdx === -1) continue;

      const headersBlock = part.slice(0, splitIdx);
      const bodyBlock = part.slice(splitIdx).replace(/^\r?\n\r?\n/, "");

      // Recurse if this part is itself a nested multipart container
      if (/Content-Type:\s*multipart\//i.test(headersBlock)) {
        const nested = extractPlainText(part);
        if (nested && nested !== "(empty body)") return nested;
        continue;
      }

      if (/Content-Type:\s*text\/plain/i.test(headersBlock) && !plainFallback) {
        plainFallback = decodeBody(bodyBlock, headersBlock);
      } else if (/Content-Type:\s*text\/html/i.test(headersBlock) && !htmlFallback) {
        htmlFallback = stripHtml(decodeBody(bodyBlock, headersBlock));
      }
    }

    const chosen = plainFallback || htmlFallback;
    if (chosen) {
      return chosen
        .replace(/\r?\n[ \t]*\r?\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .trim()
        .slice(0, 1000);
    }
  }

  // Single-part fallback
  const splitIdx = rawText.search(/\r?\n\r?\n/);
  const headersBlock = splitIdx === -1 ? "" : rawText.slice(0, splitIdx);
  let body = splitIdx === -1 ? rawText : rawText.slice(splitIdx).replace(/^\r?\n\r?\n/, "");
  body = decodeBody(body, headersBlock);
  if (/Content-Type:\s*text\/html/i.test(headersBlock)) {
    body = stripHtml(body);
  }

  return (
    body
      .replace(/\r?\n[ \t]*\r?\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .trim()
      .slice(0, 1000) || "(empty body)"
  );
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}