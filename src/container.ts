import type {
	Constructor,
	IContainer,
	RegistrationOptions,
	ResolveAllOptions,
	ResolveContext,
	Token,
} from "./interfaces/container.js";

function getName(token: Token<any>): string {
	if (typeof token === "symbol") {
		return token.description ?? token.toString();
	}

	return token.name ?? token.toString();
}

type RegistryEntry = {
	implementation: any;
	options: RegistrationOptions;
	/** Lazily filled when `options.singleton` is true */
	singletonInstance?: any;
};

function pickRegistration(
	token: Token<any>,
	entries: RegistryEntry[],
	tag: string | undefined,
): RegistryEntry {
	if (tag !== undefined) {
		const found = entries.find((e) => e.options.tag === tag);
		if (!found) {
			throw new Error(
				`No registration found for token: ${getName(token)} with tag: ${tag}`,
			);
		}
		return found;
	}

	const untagged = entries.find((e) => e.options.tag === undefined);
	if (untagged) {
		return untagged;
	}

	const fallback = entries[0];
	if (!fallback) {
		throw new Error(`No implementation found for token: ${getName(token)}`);
	}
	return fallback;
}

export class Container implements IContainer {
	private readonly registry = new Map<
		symbol | Constructor<any>,
		RegistryEntry[]
	>();

	public register<T>(
		token: Token<T>,
		implementation: any,
		options: RegistrationOptions = {},
	) {
		let existingRegistration = this.registry.get(token);
		const entry: RegistryEntry = { implementation, options };
		if (existingRegistration) {
			existingRegistration = [...existingRegistration, entry];
		}

		this.registry.set(token, existingRegistration ?? [entry]);
	}

	public resolve<T>(token: Token<T>, context?: ResolveContext): T {
		const registration = this.registry.get(token);
		if (!registration) {
			throw new Error(`No registration found for token: ${getName(token)}`);
		}

		if (registration.length === 0) {
			throw new Error(`No implementation found for token: ${getName(token)}`);
		}

		const tag = context?.tag;
		return this.resolveEntry(token, registration, tag) as T;
	}

	/**
	 * Like {@link resolve}, but returns `undefined` instead of throwing when the
	 * token has no matching registration.
	 */
	public resolveOptional<T>(
		token: Token<T>,
		context?: ResolveContext,
	): T | undefined {
		const registration = this.registry.get(token);
		if (!registration || registration.length === 0) {
			return undefined;
		}

		const tag = context?.tag;
		if (tag !== undefined && !registration.some((e) => e.options.tag === tag)) {
			return undefined;
		}

		return this.resolveEntry(token, registration, tag) as T;
	}

	private resolveEntry(
		token: Token<any>,
		registration: RegistryEntry[],
		tag: string | undefined,
	): unknown {
		const entry = pickRegistration(token, registration, tag);
		const { implementation, options } = entry;

		if (options.singleton) {
			if (entry.singletonInstance !== undefined) {
				return entry.singletonInstance;
			}

			const instance = new implementation();
			entry.singletonInstance = instance;
			return instance;
		}

		if (typeof implementation === "function" && implementation.prototype) {
			return new implementation();
		}

		return implementation;
	}

	public resolveAll<T>(token: Token<T>, options?: ResolveAllOptions): T[] {
		const instances = this.registry.get(token);
		if (!instances) {
			return [];
		}

		const filtered =
			options?.tag !== undefined
				? instances.filter((entry) => entry.options.tag === options.tag)
				: instances;

		return filtered.map((instance) => {
			if (!instance) {
				return null;
			}

			if (instance.options.singleton) {
				if (instance.singletonInstance !== undefined) {
					return instance.singletonInstance;
				}
				const created = new instance.implementation();
				instance.singletonInstance = created;
				return created;
			}

			if (
				typeof instance.implementation === "function" &&
				instance.implementation.prototype
			) {
				return new instance.implementation();
			}

			return instance.implementation;
		});
	}
}

export const container = new Container();

export function inject<T>(
	token: symbol | Constructor<T>,
	injectOptions?: { tag?: string },
) {
	return (
		_target: ClassAccessorDecoratorTarget<unknown, any>,
		_context: ClassAccessorDecoratorContext,
	): ClassAccessorDecoratorResult<unknown, any> => ({
		get(this: any) {
			const tag = injectOptions?.tag;
			return container.resolve(token, { tag });
		},
	});
}

export function injectall<T>(
	token: Token<T>,
	injectOptions?: { tag?: string },
) {
	return (
		_target: ClassAccessorDecoratorTarget<unknown, any>,
		_context: ClassAccessorDecoratorContext,
	): ClassAccessorDecoratorResult<unknown, any> => ({
		get(this: any) {
			const tag = injectOptions?.tag;
			return container.resolveAll(token, { tag });
		},
	});
}
