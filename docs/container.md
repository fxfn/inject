# Container

The `Container` class is the central registry. The package exports a default singleton instance as `container`.

```ts
import { container } from "@fxfn/inject";
```

## Tokens

A token identifies a dependency. It can be a class (including an abstract class used as an interface) or a `symbol`:

```ts
import type { Token } from "@fxfn/inject";

// Abstract class as interface token
abstract class IUserService {
  abstract find(id: string): Promise<User>;
}

// Symbol token
const ApiKey: Token<string> = Symbol("ApiKey");
```

Prefer abstract classes over symbols — they carry type information, so `resolve` infers the return type automatically.

## `register<T>(token, implementation, options?)`

Binds a token to an implementation.

```ts
container.register(IUserService, UserService);
container.register(IUserService, CachedUserService, { singleton: true });
```

Multiple registrations for the same token are allowed. Each call appends to the list.

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `singleton` | `boolean` | `false` | When `true`, the container creates one instance and reuses it |
| `tag` | `string` | `undefined` | Disambiguates multiple registrations of the same token |

## `resolve<T>(token, context?)`

Returns a single instance for the token.

```ts
const svc = container.resolve(IUserService);
```

- **Transient** (default) — a new instance is created on every call.
- **Singleton** — the instance is created on first resolve and cached.
- **Plain value** — if the implementation is not a constructor, it is returned as-is.

### Resolve context

| Field | Type | Description |
|-------|------|-------------|
| `serviceName` | `string` | Passed to logger implementations so each consumer gets a named logger |
| `tag` | `string` | Selects a specific tagged registration |

```ts
container.resolve(IDatabase, { tag: "replica" });
```

When resolving without a tag, the first untagged registration wins. If none is untagged, the first registration is used as a fallback.

## `resolveAll<T>(token)`

Returns an array of all implementations registered under the token:

```ts
container.register(IRoute, ListUsersRoute);
container.register(IRoute, CreateUserRoute);

const routes = container.resolveAll(IRoute); // [ListUsersRoute, CreateUserRoute]
```

Singleton and transient semantics apply per-entry. Returns an empty array if the token has no registrations.

## Lifetimes

| Lifetime | Behavior |
|----------|----------|
| Transient | `new implementation()` on every `resolve` call |
| Singleton | `new implementation()` on first `resolve`, cached thereafter |
| Value | Non-constructor implementations returned as-is |

## Creating a separate container

The exported `container` is a convenience singleton. You can create isolated containers for testing or scoping:

```ts
import { Container } from "@fxfn/inject";

const testContainer = new Container();
testContainer.register(IUserService, MockUserService);
```

Note that the `@inject` and `@injectall` decorators always resolve from the default `container` export.
