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
	tag?: string;
};

export type ResolveAllOptions = {
	/** When set, only registrations matching this tag are returned. Untagged registrations are excluded. */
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

	// Like resolve, but returns undefined instead of throwing when unregistered
	abstract resolveOptional<T>(
		token: Constructor<T>,
		context?: ResolveContext,
	): T | undefined;
	abstract resolveOptional<T>(
		token: symbol,
		context?: ResolveContext,
	): T | undefined;

	// Overload for Constructor tokens
	abstract resolveAll<T>(token: Constructor<T>, options?: ResolveAllOptions): T[];
	// Overload for symbol tokens
	abstract resolveAll<T>(token: symbol, options?: ResolveAllOptions): T[];
}
