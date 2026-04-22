import type { ILogger } from "./interfaces/logger.js";

export class ConsoleLogger implements ILogger {
	private lastLog!: Date | null;

	constructor(private _name: string) {
		if (!this._name) {
			this._name = this.constructor.name;
		}
	}

	private get date() {
		const date = new Date();
		const hours = date.getHours().toString().padStart(2, "0");
		const mins = date.getMinutes().toString().padStart(2, "0");
		const secs = date.getSeconds().toString().padStart(2, "0");
		const ms = date.getMilliseconds().toString().padStart(3, "0");

		// return the date in a light grey color
		return `\x1b[33;2;150;150;150m${hours}:${mins}:${secs}.${ms}\x1b[0m`;
	}

	public get name() {
		if (this._name.includes("Service")) {
			return this._name.replace("Service", "").substring(0, 7);
		}

		return this._name.substring(0, 7);
	}

	private get offset() {
		if (!this.lastLog) {
			this.lastLog = new Date();
			return 0;
		}

		const diff = Date.now() - this.lastLog.getTime();
		this.lastLog = new Date();
		return diff;
	}

	public info(message: string) {
		console.log(
			`${this.date} ${this.theme.muted(`${this.name}`)} ${message}  ${this.theme.muted(`+${this.offset}ms`)}`,
		);
	}

	public error(message: string) {
		console.error(
			`${this.date} ${this.theme.muted(`${this.name}`)} ${this.theme.error(message)}  ${this.theme.muted(`+${this.offset}ms`)}`,
		);
	}

	public get theme() {
		return {
			muted: (message: string) => `\x1b[38;2;150;150;150m${message}\x1b[0m`,
			error: (message: string) => `\x1b[38;2;255;0;0m${message}\x1b[0m`,
			date: (message: string) => `\x1b[33;2;150;150;150m${message}\x1b[0m`,
			name: (message: string) => `\x1b[38;2;255;255;255m${message}\x1b[0m`,
		};
	}
}
