export abstract class ILogger {
	abstract info(message: string): void;
	abstract error(message: string): void;
}
