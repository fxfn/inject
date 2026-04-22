export type Constructor<T> =
	| (new (
			...args: any[]
	  ) => T)
	| (abstract new (
			...args: any[]
	  ) => T);

export type Token<T> = symbol | Constructor<T>;

export type RegistrationOptions = {
	singleton?: boolean;
	/** When set, resolve with `container.resolve(token, { tag })` or `@inject(token, { tag })`. */
	tag?: string;
};

export type ResolveContext = {
	serviceName?: string;
	tag?: string;
};

export abstract class IContainer {
	abstract register<T>(
		token: Token<T>,
		implementation: any,
		options: RegistrationOptions,
	): void;

	// Overload for Constructor tokens - infers T from the constructor
	abstract resolve<T>(token: Constructor<T>, context?: ResolveContext): T;
	// Overload for symbol tokens - requires explicit type parameter
	abstract resolve<T>(token: symbol, context?: ResolveContext): T;

	// Overload for Constructor tokens
	abstract resolveAll<T>(token: Constructor<T>): T[];
	// Overload for symbol tokens
	abstract resolveAll<T>(token: symbol): T[];
}
