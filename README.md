# @fxfn/inject

A zero-dependency DI container using TypeScript 5 standard decorators. No `experimentalDecorators`, no `emitDecoratorMetadata`, no `reflect-metadata`.

## Install

```sh
bun add @fxfn/inject
```

## Register and resolve

```ts
import { container } from "@fxfn/inject";

// Interface → implementation
container.register(IUserService, UserService);
const svc = container.resolve(IUserService); // new instance each time

// Singleton
container.register(IRouter, RouterService, { singleton: true });
const router = container.resolve(IRouter); // same instance every time

// Symbol token with a plain value
const ApiKey = Symbol("ApiKey");
container.register(ApiKey, process.env.API_KEY!);
```

## Decorators

`@inject` and `@injectall` use the TC39 standard `accessor` keyword for lazy resolution.

```ts
import { inject, injectall } from "@fxfn/inject";

class MyService {
  @inject(IConfig)
  accessor config!: IConfig;

  @injectall(IRoute)
  accessor routes!: IRoute[];
}
```

Dependencies are resolved on first property access, not at construction time.

## Tagged injection

Distinguish between multiple registrations of the same token:

```ts
container.register(IDatabase, PrimaryDb, { singleton: true, tag: "primary" });
container.register(IDatabase, ReplicaDb, { singleton: true, tag: "replica" });

class MyService {
  @inject(IDatabase, { tag: "primary" })
  accessor db!: IDatabase;
}
```

When resolving without a tag, the first untagged registration wins. If none is untagged, the first registration is used as a fallback.

## Package exports

| Import | What it provides |
|--------|-----------------|
| `@fxfn/inject` | `container`, `Container`, `inject`, `injectall`, `IContainer`, `Token`, `Constructor`, `RegistrationOptions`, `ResolveContext` |

## Documentation

| Topic | Description |
|-------|-------------|
| [Container](./docs/container.md) | `register`, `resolve`, `resolveAll`, singleton and transient lifetimes |
| [Decorators](./docs/decorators.md) | `@inject`, `@injectall`, tagged injection, lazy resolution |

## AI agent skills

Agent skills for `@fxfn/inject` live in the shared [fxfn/skills](https://github.com/fxfn/skills) repository, alongside the skills for `@fxfn/router`, `@fxfn/dal`, and `@fxfn/disco`.

| Skill | Use for |
|-------|---------|
| `inject-container-setup` | Registering/resolving services, tokens, lifetimes, tags |
| `inject-decorators` | `@inject` / `@injectall`, the `accessor` keyword, tsconfig |

```sh
git clone https://github.com/fxfn/skills.git .claude/skills/fxfn   # or .cursor/skills/fxfn
```
