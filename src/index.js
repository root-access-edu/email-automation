function decodeQuotedPrintable(input) {
  return input
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
}

function extractPlainText(rawText) {
  const plainMatch = rawText.match(
    /Content-Type:\s*text\/plain[^\r\n]*[\r\n]+(?:Content-(?:Transfer-Encoding|Disposition):[^\r\n]+[\r\n]+)*[\r\n]*([\s\S]*?)(?=\r?\n--|\r?\n\r?\n--|$)/i
  );

  let body = plainMatch
    ? plainMatch[1]
    : rawText.split(/\r?\n\r?\n/).slice(1).join("\n\n");

  const isQuotedPrintable =
    /Content-Transfer-Encoding:\s*quoted-printable/i.test(
      plainMatch ? plainMatch[0] : rawText
    );

  if (isQuotedPrintable) {
    body = decodeQuotedPrintable(body);
  }

  body = body
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r?\n[ \t]*\r?\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();

  return body.slice(0, 1000) || "(empty body)";
}

export default {
  async email(message, env, ctx) {
    const subject = (message.headers.get("subject") || "(no subject)").slice(0, 256);
    const rawText = await new Response(message.raw).text();
    const cleanBody = extractPlainText(rawText);

    const payload = {
      username: "Cloudflare Mail",
      embeds: [
        {
          title: subject,
          color: 0xf48120,
          fields: [
            { name: "From", value: (message.from || "(unknown)").slice(0, 1024), inline: true },
            { name: "To", value: (message.to || "contact@guroo.tech").slice(0, 1024), inline: true },
            { name: "Body", value: cleanBody, inline: false },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };

    ctx.waitUntil(
      (async () => {
        const res = await fetch(env.DISCORD_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          console.error(`Discord webhook failed (${res.status}): ${await res.text()}`);
        }
      })()
    );

    // Optional: keep a copy in Gmail
    // await message.forward("root.edu.agents@gmail.com");
  },
};
