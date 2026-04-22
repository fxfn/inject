import type {
	Constructor,
	IContainer,
	RegistrationOptions,
	ResolveContext,
	Token,
} from "./interfaces/container.js";
import { ILogger } from "./interfaces/logger.js";
import { ConsoleLogger } from "./logger.js";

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
	// Cache loggers per service class to avoid creating duplicates
	private readonly loggerCache = new Map<string, ILogger>();

	// just instantiate the concrete implementation here for logging.
	// this would usually be injected...
	// but this *is* the container, so we can't yet.
	private readonly logger = new ConsoleLogger("DI");

	public register<T>(
		token: Token<T>,
		implementation: any,
		options: RegistrationOptions = {},
	) {
		const tagPart = options.tag !== undefined ? ` #${options.tag}` : "";
		this.logger.info(
			`Registering ${getName(implementation)} as ${getName(token)}${tagPart} ${options.singleton ? "[S]" : "[T]"}`,
		);

		let existingRegistration = this.registry.get(token);
		const entry: RegistryEntry = { implementation, options };
		if (existingRegistration) {
			existingRegistration = [...existingRegistration, entry];
		}

		this.registry.set(token, existingRegistration ?? [entry]);
	}

	// Overload signatures
	// public resolve<T>(token: Constructor<T>, context?: { serviceName?: string }): T;
	// public resolve<T>(token: symbol, context?: { serviceName?: string }): T;
	// Implementation signature
	public resolve<T>(token: Token<T>, context?: ResolveContext): T {
		const registration = this.registry.get(token);
		if (!registration) {
			throw new Error(`No registration found for token: ${getName(token)}`);
		}

		if (registration.length === 0) {
			throw new Error(`No implementation found for token: ${getName(token)}`);
		}

		const tag = context?.tag;
		const entry = pickRegistration(token, registration, tag);
		const { implementation, options } = entry;

		// Special handling for ILogger: create a logger with the service name
		if (token === ILogger && context?.serviceName) {
			const serviceName = context.serviceName;
			const cacheKey = serviceName;
			if (!this.loggerCache.has(cacheKey)) {
				// Use the registered implementation, but instantiate it with the service name
				if (typeof implementation === "function" && implementation.prototype) {
					// Try to instantiate with service name (assumes logger constructors accept name parameter)
					this.loggerCache.set(cacheKey, new implementation(serviceName));
				} else {
					// If it's not a constructor (e.g., a pre-instantiated logger), use it as-is
					this.loggerCache.set(cacheKey, implementation);
				}
			}
			return this.loggerCache.get(cacheKey) as T;
		}
		if (options.singleton) {
			if (entry.singletonInstance !== undefined) {
				return entry.singletonInstance as T;
			}

			this.logger.info(`Creating singleton instance of ${getName(token)}`);
			const instance = new implementation();
			entry.singletonInstance = instance;
			return instance as T;
		}

		// check if the implementation is a constructor
		if (typeof implementation === "function" && implementation.prototype) {
			return new implementation();
		}

		return implementation;
	}

	// Overload signatures
	// public resolveAll<T>(token: Constructor<T>): T[] | null;
	// public resolveAll<T>(token: symbol): T[] | null;
	// Implementation signature
	public resolveAll<T>(token: Token<T>): T[] {
		const instances = this.registry.get(token);
		if (!instances) {
			return [];
		}

		return instances.map((instance) => {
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
			const serviceName = this.constructor?.name || "Unknown";
			const tag = injectOptions?.tag;
			return container.resolve(token, { serviceName, tag });
		},
	});
}

export function injectall<T>(token: Token<T>) {
	return (
		_target: ClassAccessorDecoratorTarget<unknown, any>,
		_context: ClassAccessorDecoratorContext,
	): ClassAccessorDecoratorResult<unknown, any> => ({
		get(this: any) {
			return container.resolveAll(token);
		},
	});
}
