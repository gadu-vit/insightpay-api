import { AppError } from "./app.error";

export class GatewayError extends AppError {
  constructor(
    message: string,
    statusCode: number,
    code: string,
    public readonly uncertain: boolean,
  ) {
    super(message, statusCode, code);

    this.name = "GatewayError";
  }
}
