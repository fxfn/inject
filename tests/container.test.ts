import { describe, expect, it } from "bun:test";
import { Container, container, inject, injectall } from "../src/container.js";

// ── Test fixtures ──────────────────────────────────────────────────────

abstract class IGreeter {
	abstract greet(): string;
}

class HelloGreeter implements IGreeter {
	greet() {
		return "hello";
	}
}

class FormalGreeter implements IGreeter {
	greet() {
		return "good day";
	}
}

class CasualGreeter implements IGreeter {
	greet() {
		return "yo";
	}
}

abstract class ICounter {
	abstract value: number;
	abstract increment(): void;
}

class Counter implements ICounter {
	value = 0;
	increment() {
		this.value++;
	}
}

// ── Container.register ─────────────────────────────────────────────────

describe("Container.register", () => {
	it("registers a class implementation for an abstract token", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		expect(c.resolve(IGreeter)).toBeInstanceOf(HelloGreeter);
	});

	it("registers with a symbol token", () => {
		const c = new Container();
		const token = Symbol("MyToken");
		c.register(token, HelloGreeter);
		expect(c.resolve<IGreeter>(token)).toBeInstanceOf(HelloGreeter);
	});

	it("allows multiple registrations for the same token", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		c.register(IGreeter, FormalGreeter);
		const all = c.resolveAll(IGreeter);
		expect(all).toHaveLength(2);
	});

	it("registers with singleton option", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { singleton: true });
		const a = c.resolve(IGreeter);
		const b = c.resolve(IGreeter);
		expect(a).toBe(b);
	});

	it("registers with a tag", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "default" });
		c.register(IGreeter, FormalGreeter, { tag: "formal" });
		expect(c.resolve(IGreeter, { tag: "formal" })).toBeInstanceOf(
			FormalGreeter,
		);
	});
});

// ── Container.resolve ──────────────────────────────────────────────────

describe("Container.resolve", () => {
	describe("transient (default)", () => {
		it("creates a new instance on every call", () => {
			const c = new Container();
			c.register(ICounter, Counter);
			const a = c.resolve(ICounter);
			const b = c.resolve(ICounter);
			expect(a).not.toBe(b);
			expect(a).toBeInstanceOf(Counter);
		});
	});

	describe("singleton", () => {
		it("returns the same instance across calls", () => {
			const c = new Container();
			c.register(ICounter, Counter, { singleton: true });
			const a = c.resolve(ICounter);
			a.increment();
			const b = c.resolve(ICounter);
			expect(b.value).toBe(1);
			expect(a).toBe(b);
		});
	});

	describe("non-constructor implementations", () => {
		it("returns a plain object as-is", () => {
			const c = new Container();
			const obj = { greet: () => "literal" };
			const token = Symbol("plain");
			c.register(token, obj);
			expect(c.resolve<{ greet: () => string }>(token)).toBe(obj);
		});

		it("returns a primitive value as-is", () => {
			const c = new Container();
			const token = Symbol("config");
			c.register(token, "some-value");
			expect(c.resolve<string>(token)).toBe("some-value");
		});
	});

	describe("error cases", () => {
		it("throws when token has no registrations", () => {
			const c = new Container();
			expect(() => c.resolve(IGreeter)).toThrow(
				/No registration found for token/,
			);
		});

		it("throws with the symbol description in error message", () => {
			const c = new Container();
			const token = Symbol("MyService");
			expect(() => c.resolve(token)).toThrow("MyService");
		});

		it("throws with the class name in error message", () => {
			const c = new Container();
			expect(() => c.resolve(IGreeter)).toThrow("IGreeter");
		});
	});
});

// ── Container.resolveOptional ──────────────────────────────────────────

describe("Container.resolveOptional", () => {
	it("returns the instance when the token is registered", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		expect(c.resolveOptional(IGreeter)).toBeInstanceOf(HelloGreeter);
	});

	it("returns undefined when the token is not registered", () => {
		const c = new Container();
		expect(c.resolveOptional(IGreeter)).toBeUndefined();
	});

	it("returns undefined when the requested tag has no match", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "a" });
		expect(c.resolveOptional(IGreeter, { tag: "missing" })).toBeUndefined();
	});

	it("resolves the tagged registration when present", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "a" });
		c.register(IGreeter, FormalGreeter, { tag: "b" });
		expect(c.resolveOptional(IGreeter, { tag: "b" })).toBeInstanceOf(
			FormalGreeter,
		);
	});

	it("honors singleton lifetime", () => {
		const c = new Container();
		c.register(ICounter, Counter, { singleton: true });
		const a = c.resolveOptional(ICounter);
		const b = c.resolveOptional(ICounter);
		expect(a).toBe(b);
	});
});

// ── Tagged registrations ───────────────────────────────────────────────

describe("tagged registrations", () => {
	it("resolves tagged registration when tag is specified", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "casual" });
		c.register(IGreeter, FormalGreeter, { tag: "formal" });
		const result = c.resolve(IGreeter, { tag: "formal" });
		expect(result).toBeInstanceOf(FormalGreeter);
	});

	it("throws when specified tag does not exist", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "casual" });
		expect(() => c.resolve(IGreeter, { tag: "nonexistent" })).toThrow(
			/No registration found for token.*with tag.*nonexistent/,
		);
	});

	it("prefers untagged registration when no tag is requested", () => {
		const c = new Container();
		c.register(IGreeter, FormalGreeter, { tag: "formal" });
		c.register(IGreeter, HelloGreeter);
		const result = c.resolve(IGreeter);
		expect(result).toBeInstanceOf(HelloGreeter);
	});

	it("falls back to first entry when all are tagged and no tag requested", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "a" });
		c.register(IGreeter, FormalGreeter, { tag: "b" });
		const result = c.resolve(IGreeter);
		expect(result).toBeInstanceOf(HelloGreeter);
	});

	it("tagged singletons are independent per tag", () => {
		const c = new Container();
		c.register(ICounter, Counter, { singleton: true, tag: "x" });
		c.register(ICounter, Counter, { singleton: true, tag: "y" });

		const x = c.resolve(ICounter, { tag: "x" });
		x.increment();

		const y = c.resolve(ICounter, { tag: "y" });
		expect(y.value).toBe(0);
		expect(x.value).toBe(1);
	});
});

// ── Container.resolveAll ───────────────────────────────────────────────

describe("Container.resolveAll", () => {
	it("returns empty array when no registrations exist", () => {
		const c = new Container();
		expect(c.resolveAll(IGreeter)).toEqual([]);
	});

	it("returns all registered implementations", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		c.register(IGreeter, FormalGreeter);
		c.register(IGreeter, CasualGreeter);
		const all = c.resolveAll(IGreeter);
		expect(all).toHaveLength(3);
		expect(all[0]).toBeInstanceOf(HelloGreeter);
		expect(all[1]).toBeInstanceOf(FormalGreeter);
		expect(all[2]).toBeInstanceOf(CasualGreeter);
	});

	it("creates new transient instances on each call", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		const [a] = c.resolveAll(IGreeter);
		const [b] = c.resolveAll(IGreeter);
		expect(a).not.toBe(b);
	});

	it("returns the same singleton instance across calls", () => {
		const c = new Container();
		c.register(ICounter, Counter, { singleton: true });
		const a = c.resolveAll(ICounter)[0] as ICounter;
		a.increment();
		const b = c.resolveAll(ICounter)[0] as ICounter;
		expect(a).toBe(b);
		expect(b.value).toBe(1);
	});

	it("handles a mix of transient and singleton registrations", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { singleton: true });
		c.register(IGreeter, FormalGreeter);

		const [s1, t1] = c.resolveAll(IGreeter);
		const [s2, t2] = c.resolveAll(IGreeter);
		expect(s1).toBe(s2);
		expect(t1).not.toBe(t2);
	});

	it("returns non-constructor values as-is", () => {
		const c = new Container();
		const token = Symbol("configs");
		const val = { key: "value" };
		c.register(token, val);
		const [resolved] = c.resolveAll(token);
		expect(resolved).toBe(val);
	});

	it("works with symbol tokens", () => {
		const c = new Container();
		const token = Symbol("plugins");
		c.register(token, HelloGreeter);
		c.register(token, FormalGreeter);
		const all = c.resolveAll<IGreeter>(token);
		expect(all).toHaveLength(2);
		expect((all[0] as IGreeter).greet()).toBe("hello");
		expect((all[1] as IGreeter).greet()).toBe("good day");
	});

	it("filters by tag when options.tag is set", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "a" });
		c.register(IGreeter, FormalGreeter, { tag: "b" });
		c.register(IGreeter, CasualGreeter, { tag: "a" });

		const a = c.resolveAll(IGreeter, { tag: "a" });
		expect(a).toHaveLength(2);
		expect(a[0]).toBeInstanceOf(HelloGreeter);
		expect(a[1]).toBeInstanceOf(CasualGreeter);

		const b = c.resolveAll(IGreeter, { tag: "b" });
		expect(b).toHaveLength(1);
		expect(b[0]).toBeInstanceOf(FormalGreeter);
	});

	it("excludes untagged registrations when filtering by tag", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		c.register(IGreeter, FormalGreeter, { tag: "x" });

		const tagged = c.resolveAll(IGreeter, { tag: "x" });
		expect(tagged).toHaveLength(1);
		expect(tagged[0]).toBeInstanceOf(FormalGreeter);
	});

	it("returns empty array when no registrations match the tag", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter, { tag: "x" });
		expect(c.resolveAll(IGreeter, { tag: "missing" })).toEqual([]);
	});

	it("returns all entries (tagged and untagged) when no tag is requested", () => {
		const c = new Container();
		c.register(IGreeter, HelloGreeter);
		c.register(IGreeter, FormalGreeter, { tag: "x" });
		expect(c.resolveAll(IGreeter)).toHaveLength(2);
	});
});

// ── Decorators ─────────────────────────────────────────────────────────

describe("@inject decorator", () => {
	it("lazily resolves a dependency via the global container", () => {
		container.register(IGreeter, HelloGreeter);

		class MyService {
			@inject(IGreeter) accessor greeter!: IGreeter;
		}

		const svc = new MyService();
		expect(svc.greeter.greet()).toBe("hello");
	});

	it("resolves a tagged dependency", () => {
		container.register(IGreeter, FormalGreeter, { tag: "polite" });

		class MyService {
			@inject(IGreeter, { tag: "polite" }) accessor greeter!: IGreeter;
		}

		const svc = new MyService();
		expect(svc.greeter).toBeInstanceOf(FormalGreeter);
	});
});

describe("@injectall decorator", () => {
	it("lazily resolves all implementations via the global container", () => {
		container.register(IGreeter, CasualGreeter);

		class Orchestrator {
			@injectall(IGreeter) accessor greeters!: IGreeter[];
		}

		const o = new Orchestrator();
		const greetings = o.greeters.map((g) => g.greet());
		expect(greetings).toContain("yo");
	});

	it("resolves only tagged implementations when a tag is provided", () => {
		const token = Symbol("scoped-greeters");
		container.register(token, HelloGreeter, { tag: "alpha" });
		container.register(token, FormalGreeter, { tag: "beta" });
		container.register(token, CasualGreeter, { tag: "alpha" });

		class Orchestrator {
			@injectall(token, { tag: "alpha" }) accessor greeters!: IGreeter[];
		}

		const o = new Orchestrator();
		expect(o.greeters).toHaveLength(2);
		const greetings = o.greeters.map((g) => g.greet()).sort();
		expect(greetings).toEqual(["hello", "yo"]);
	});
});

// ── Edge cases ─────────────────────────────────────────────────────────

describe("edge cases", () => {
	it("symbol without description uses toString() in error", () => {
		const c = new Container();
		const token = Symbol();
		expect(() => c.resolve(token)).toThrow(/Symbol/);
	});

	it("separate Container instances are fully isolated", () => {
		const a = new Container();
		const b = new Container();
		a.register(IGreeter, HelloGreeter);
		expect(a.resolve(IGreeter)).toBeInstanceOf(HelloGreeter);
		expect(() => b.resolve(IGreeter)).toThrow();
	});
});
