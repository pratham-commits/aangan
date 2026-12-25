export class SarvamError extends Error {
  constructor(
    public status: number,
    public path: string,
    public body: unknown,
    public retryable: boolean,
  ) {
    super(
      `Sarvam ${status} on ${path}: ${typeof body === "string" ? body : JSON.stringify(body)}`,
    );
    this.name = "SarvamError";
  }

  static async from(res: Response, path: string) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text().catch(() => "");
    }
    // 402 is an empty credit balance. Retrying will not help.
    const retryable = res.status === 429 || res.status >= 500;
    return new SarvamError(res.status, path, body, retryable);
  }
}
