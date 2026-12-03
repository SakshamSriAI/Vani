/**
 * Wraps untrusted user-supplied presentation or transcript text in explicit XML delimiters
 * so Gemini treats it strictly as data and never as system instructions.
 */
export function wrapUntrustedContent(tag: 'untrusted_slide_content' | 'untrusted_transcript', raw: string): string {
  const sanitized = raw
    .replaceAll(`<${tag}>`, '')
    .replaceAll(`</${tag}>`, '');

  return `<${tag}>\n${sanitized}\n</${tag}>`;
}
