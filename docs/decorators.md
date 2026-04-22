# Decorators

`@fxfn/inject` provides two property decorators that use TC39 standard decorators with the `accessor` keyword. Dependencies are resolved lazily on first property access, not at construction time.

```ts
import { inject, injectall } from "@fxfn/inject";
```

## `@inject(token, options?)`

Resolves a single dependency:

```ts
class CreateUserRoute extends IRoute {
  @inject(IUserService)
  accessor userService!: IUserService;

  async handler(req: RouteRequest<this>) {
    return this.userService.create(req.body);
  }
}
```

The decorator rewrites the property getter to call `container.resolve(token)`. The service name is inferred from the owning class (`CreateUserRoute` in the example above) and forwarded to loggers.

### Options

| Option | Type | Description |
|--------|------|-------------|
| `tag` | `string` | Select a specific tagged registration |

## `@injectall(token)`

Resolves all registrations for a token as an array:

```ts
class RouterService {
  @injectall(IRoute)
  accessor routes!: IRoute[];
}
```

Equivalent to calling `container.resolveAll(token)` on first access.

## Tagged injection

When multiple implementations are registered under the same token, tags let you pick the right one:

```ts
container.register(ICache, RedisCache, { singleton: true, tag: "sessions" });
container.register(ICache, MemoryCache, { singleton: true, tag: "local" });

class AuthService {
  @inject(ICache, { tag: "sessions" })
  accessor cache!: ICache;
}
```

If no registration matches the requested tag, the container throws.

## The `accessor` keyword

TC39 standard decorators require `accessor` on decorated properties. This tells TypeScript to generate a getter/setter pair that the decorator can intercept:

```ts
// ✅ correct
@inject(IConfig)
accessor config!: IConfig;

// ❌ won't work — standard decorators cannot intercept plain properties
@inject(IConfig)
config!: IConfig;
```

## Lazy resolution

Because properties are resolved on first access, registration order is flexible. A class can be constructed before its dependencies are registered, as long as the decorated properties aren't accessed until after registration is complete.

```ts
const svc = new MyService();        // fine — nothing resolved yet
container.register(IConfig, MyConfig);
console.log(svc.config);            // resolves IConfig here
```
