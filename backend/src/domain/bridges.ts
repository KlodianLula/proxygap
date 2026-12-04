import type { MentorPayload } from '@proxygap/shared';

export interface GranularSkillSeed {
  id: number;
  name: string;
  parentId: number | null;
  source: 'granular';
  domainTag: string;
  baseHours: number;
}

export interface TransferBridgeSeed {
  fromSkillId: number;
  toSkillId: number;
  transferType: 'direct_transfer' | 'adaptable';
  credit: number;
  bridgeSummary: string;
  dartSnippet: string;
  kotlinSnippet: string;
}

export const GRANULAR_KOTLIN_SKILLS: GranularSkillSeed[] = [
  {
    id: 5001,
    name: 'Kotlin Null Safety & Type System',
    parentId: 124,
    source: 'granular',
    domainTag: 'kotlin-core',
    baseHours: 4,
  },
  {
    id: 5002,
    name: 'Data Classes & Sealed Hierarchies',
    parentId: 124,
    source: 'granular',
    domainTag: 'kotlin-core',
    baseHours: 4,
  },
  {
    id: 5003,
    name: 'Extension Functions & Lambdas',
    parentId: 124,
    source: 'granular',
    domainTag: 'kotlin-core',
    baseHours: 3.5,
  },
  {
    id: 5004,
    name: 'Coroutines & Structured Concurrency',
    parentId: 124,
    source: 'granular',
    domainTag: 'async',
    baseHours: 6,
  },
  {
    id: 5005,
    name: 'Gradle & JVM Tooling',
    parentId: 124,
    source: 'granular',
    domainTag: 'tooling',
    baseHours: 4,
  },
  {
    id: 5006,
    name: 'Ktor HTTP Services',
    parentId: 124,
    source: 'granular',
    domainTag: 'backend',
    baseHours: 5,
  },
  {
    id: 5007,
    name: 'Jetpack Compose UI',
    parentId: 110,
    source: 'granular',
    domainTag: 'mobile',
    baseHours: 6,
  },
];

// Explicit prerequisite edges separate from skills.json parent_id categorization.
// [skillId, prerequisiteSkillId]
export const PREREQUISITE_EDGES: Array<[number, number]> = [
  [5002, 5001],
  [5003, 5001],
  [5004, 5001],
  [5004, 5003],
  [124, 5001],
  [124, 5002],
  [124, 5003],
  [5006, 124],
  [5006, 5004],
  [5006, 5005],
  [5007, 124],
  [5007, 5003],
  [110, 124],
  [110, 5004],
  [110, 5007],
  [80, 124],
  [80, 5005],
];

export const TRANSFER_BRIDGES: TransferBridgeSeed[] = [
  {
    fromSkillId: 186, // Dart
    toSkillId: 5001,
    transferType: 'direct_transfer',
    credit: 0.6,
    bridgeSummary:
      'Dart sound null safety (?, ??, ?.) maps directly to Kotlin (?, ?:, ?., plus scope function let).',
    dartSnippet: `final String? rawName = user?.name;\nfinal display = rawName ?? 'Guest';`,
    kotlinSnippet: `val rawName: String? = user?.name\nval display = rawName ?: "Guest"`,
  },
  {
    fromSkillId: 186, // Dart
    toSkillId: 5002,
    transferType: 'direct_transfer',
    credit: 0.5,
    bridgeSummary:
      'Dart 3 sealed classes & immutable models map cleanly to Kotlin data class, sealed interface, and exhaustive when.',
    dartSnippet: `sealed class AuthState {}\nclass SignedIn extends AuthState { final String uid; SignedIn(this.uid); }`,
    kotlinSnippet: `sealed interface AuthState\ndata class SignedIn(val uid: String) : AuthState`,
  },
  {
    fromSkillId: 186, // Dart
    toSkillId: 5003,
    transferType: 'direct_transfer',
    credit: 0.55,
    bridgeSummary:
      'Dart extension methods map to Kotlin extension functions, plus Kotlin trailing-lambda syntax for DSLs.',
    dartSnippet: `extension Slug on String {\n  String toSlug() => toLowerCase().replaceAll(' ', '-');\n}`,
    kotlinSnippet: `fun String.toSlug(): String = lowercase().replace(" ", "-")`,
  },
  {
    fromSkillId: 186, // Dart
    toSkillId: 5004,
    transferType: 'adaptable',
    credit: 0.35,
    bridgeSummary:
      'Dart async/await (Future/Stream) transfers conceptually to suspend/Flow, but Kotlin runs multi-threaded via Dispatchers and CoroutineScope.',
    dartSnippet: `Future<User> loadUser() async {\n  final res = await api.fetch();\n  return User.fromJson(res);\n}`,
    kotlinSnippet: `suspend fun loadUser(): User = withContext(Dispatchers.IO) {\n  api.fetch().toUser()\n}`,
  },
  {
    fromSkillId: 186, // Dart
    toSkillId: 124, // Kotlin
    transferType: 'adaptable',
    credit: 0.45,
    bridgeSummary:
      'Dart OOP, strong typing, and null safety carry over strongly; adapt to val/var, expressions (if/when), and JVM interop.',
    dartSnippet: `final label = score >= 80 ? 'Pass' : 'Retry';`,
    kotlinSnippet: `val label = if (score >= 80) "Pass" else "Retry"`,
  },
  {
    fromSkillId: 42, // Flutter
    toSkillId: 5007, // Jetpack Compose UI
    transferType: 'direct_transfer',
    credit: 0.55,
    bridgeSummary:
      'Flutter declarative widgets (StatelessWidget/StatefulWidget) map directly to @Composable functions and remember state.',
    dartSnippet: `class Greeting extends StatelessWidget {\n  @override Widget build(BuildContext context) => Text('Hi');\n}`,
    kotlinSnippet: `@Composable\nfun Greeting() {\n  Text("Hi")\n}`,
  },
  {
    fromSkillId: 42, // Flutter
    toSkillId: 110, // Android
    transferType: 'adaptable',
    credit: 0.3,
    bridgeSummary:
      'Mobile UI lifecycle and async state patterns carry over, while Android adds Activity/ViewModel, permissions, and Gradle manifests.',
    dartSnippet: `// Flutter State<T> initState / dispose lifecycle`,
    kotlinSnippet: `// Android ViewModel + viewModelScope + LifecycleOwner`,
  },
  {
    fromSkillId: 377, // REST API
    toSkillId: 5006, // Ktor HTTP Services
    transferType: 'adaptable',
    credit: 0.4,
    bridgeSummary:
      'HTTP routing, status codes, and JSON contracts transfer directly; learn Ktor plugin DSL and kotlinx.serialization.',
    dartSnippet: `// REST client parsing JSON response`,
    kotlinSnippet: `get("/api/health") { call.respond(mapOf("ok" to true)) }`,
  },
  {
    fromSkillId: 26, // TypeScript
    toSkillId: 5001,
    transferType: 'direct_transfer',
    credit: 0.4,
    bridgeSummary:
      'TypeScript strictNullChecks and optional chaining (?.) map neatly to Kotlin nullable types and Elvis (?:).',
    dartSnippet: `const name = user?.name ?? 'Guest';`,
    kotlinSnippet: `val name = user?.name ?: "Guest"`,
  },
];

export const OFFLINE_MENTOR_PACK: Record<number, MentorPayload> = {
  5001: {
    title: 'Kotlin Null Safety & Type System (Dart Bridge)',
    mentalModelAnchor:
      'You already master sound null safety in Dart (`String?`, `?.`, `??`). Kotlin enforces the exact same compile-time null guarantees—with `val` replacing `final` and `?:` replacing `??`.',
    dartComparison:
      'Dart uses `final` for single-assignment variables and `??` for null coalescing. Kotlin uses `val` (immutable reference), `var` (mutable), and the Elvis operator `?:` plus `?.let { ... }` for scoped non-null execution.',
    kotlinExplanation:
      'In Kotlin, `if` and `when` are expressions that return values, smart casts narrow `String?` to `String` automatically after a null check, and `?: return` lets you early-exit cleanly.',
    dartCode: `String formatBio(String? bio) {\n  final cleaned = bio?.trim();\n  return cleaned ?? 'No bio yet';\n}`,
    kotlinCode: `fun formatBio(bio: String?): String {\n  val cleaned = bio?.trim()\n  return cleaned ?: "No bio yet"\n}`,
    gotchas: [
      'Do not write `final` or semicolons—use `val` (read-only) or `var` (reassignable).',
      'Kotlin `val` means read-only reference, not deep compile-time `const` (use `const val` for compile-time constants).',
      'Avoid `!!` (like Dart `!` bang operator) unless an invariant makes null impossible.',
    ],
    exercisePrompt:
      'Write a Kotlin function `safeUpperName(name: String?): String` that trims `name`, uppercases it, and returns `"ANONYMOUS"` if `name` is null or blank.',
    starterCode: `fun safeUpperName(name: String?): String {\n  // TODO: bridge from Dart ?. and ??\n}`,
    hint: 'Use `name?.trim()?.takeIf { it.isNotEmpty() }?.uppercase() ?: "ANONYMOUS"`.',
  },
  5002: {
    title: 'Data Classes & Sealed Hierarchies (vs Dart Models)',
    mentalModelAnchor:
      'Think of `data class` as built-in `freezed` / `equatable` without `build_runner`, and `sealed interface` as Dart 3 `sealed class` with exhaustive `when`.',
    dartComparison:
      'In Dart you write boilerplate `copyWith`, `==`, `hashCode`, or run `build_runner`. Kotlin generates `equals`, `hashCode`, `toString`, and `copy()` automatically for every `data class`.',
    kotlinExplanation:
      'Combine `sealed interface` (or `sealed class`) with `data class` / `data object` variants and an exhaustive `when` expression so the compiler flags missing state branches.',
    dartCode: `sealed class LoadState {}\nclass Loaded extends LoadState {\n  final int count;\n  Loaded(this.count);\n}`,
    kotlinCode: `sealed interface LoadState {\n  data object Loading : LoadState\n  data class Loaded(val count: Int) : LoadState\n}`,
    gotchas: [
      'A `data class` must have at least one primary constructor parameter marked `val` or `var`.',
      'Kotlin `when` requires an `else` branch ONLY when used as an expression over non-sealed types.',
      'Use `data object` (Kotlin 1.9+) instead of plain `object` for nicer `toString()` on empty variants.',
    ],
    exercisePrompt:
      'Define a `sealed interface ApiResult` with `Success(val items: List<String>)` and `Failure(val reason: String)`, plus a `render(result: ApiResult): String` using `when`.',
    starterCode: `sealed interface ApiResult {\n  // TODO\n}\n\nfun render(result: ApiResult): String = when (result) {\n  // TODO\n}`,
    hint: 'Use `data class Success(val items: List<String>) : ApiResult`.',
  },
  5003: {
    title: 'Extension Functions & Lambdas (vs Dart Extensions)',
    mentalModelAnchor:
      'Dart `extension Name on Type` maps 1:1 to Kotlin `fun Type.method()`, and Kotlin lets you pass the last lambda outside parentheses for clean DSLs.',
    dartComparison:
      'Dart requires naming an extension block (`extension StringX on String`). Kotlin declares top-level receiver functions directly (`fun String.toSlug()`), and single-parameter lambdas receive an implicit `it`.',
    kotlinExplanation:
      'Standard library functions like `.map { it.trim() }`, `.filter { it.isNotEmpty() }`, and scope functions (`let`, `apply`, `also`) all rely on receiver lambdas and trailing-lambda syntax.',
    dartCode: `extension Words on String {\n  int wordCount() => trim().split(RegExp(r'\\s+')).length;\n}`,
    kotlinCode: `fun String.wordCount(): Int =\n  trim().split(Regex("\\\\s+")).filter { it.isNotEmpty() }.size`,
    gotchas: [
      'Extension functions are resolved statically by declared type, not dynamically overridden like virtual methods.',
      'Use `it` only in short single-line lambdas; name parameters explicitly (`user -> ...`) for nested lambdas.',
    ],
    exercisePrompt:
      'Write a Kotlin extension function `fun List<Int>.sumPositive(): Int` that sums only numbers `> 0`.',
    starterCode: `fun List<Int>.sumPositive(): Int {\n  // TODO\n}`,
    hint: 'Chain `.filter { it > 0 }.sum()`.',
  },
  5004: {
    title: 'Coroutines & Flow (vs Dart Future & Stream)',
    mentalModelAnchor:
      'Dart `Future` + `async/await` maps to `suspend fun`, and `Stream` maps to cold `Flow<T>`—with the huge difference that Kotlin runs across real threads via `Dispatchers`.',
    dartComparison:
      'Dart runs on a single-threaded event loop isolate by default. Kotlin coroutines use **structured concurrency** (`CoroutineScope`) so parent cancellation automatically cancels child jobs, and `withContext(Dispatchers.IO)` moves blocking I/O off the main thread.',
    kotlinExplanation:
      'Mark async functions with `suspend` instead of returning `Future<T>`, launch parallel work with `async { ... }.awaitAll()`, and collect reactive streams with `flow { emit(...) }.collect { ... }`.',
    dartCode: `Future<List<String>> loadDashboard() async {\n  final a = fetchSkills();\n  final b = fetchGoals();\n  return await Future.wait([a, b]);\n}`,
    kotlinCode: `suspend fun loadDashboard(): Pair<Skills, Goals> = coroutineScope {\n  val a = async { fetchSkills() }\n  val b = async { fetchGoals() }\n  a.await() to b.await()\n}`,
    gotchas: [
      'Never use `GlobalScope.launch` in production—tie coroutines to a lifecycle-aware `CoroutineScope`.',
      'Kotlin `Flow` is **cold** by default (runs per collector), unlike Dart broadcast `Stream`s.',
      'Do not block threads with `Thread.sleep`; use `delay(...)` inside `suspend` functions.',
    ],
    exercisePrompt:
      'Write a `suspend fun fetchPair()` using `coroutineScope` and `async` to run `loadProfile()` and `loadRoadmap()` concurrently and return them as a `Pair`.',
    starterCode: `suspend fun fetchPair(): Pair<String, String> = coroutineScope {\n  // TODO\n}`,
    hint: 'Create two `async { ... }` deferreds and return `profile.await() to roadmap.await()`.',
  },
  5005: {
    title: 'Gradle Kotlin DSL & JVM Tooling (vs pubspec.yaml)',
    mentalModelAnchor:
      'Think of `build.gradle.kts` as `pubspec.yaml` + `dart_tool` combined, with type-safe Kotlin scripts managing dependencies, plugins, and builds.',
    dartComparison:
      'Dart uses `pubspec.yaml` and `dart pub get`. Kotlin uses Gradle Wrapper (`./gradlew build` / `./gradlew test`) configured in `build.gradle.kts` and `settings.gradle.kts`.',
    kotlinExplanation:
      'Dependencies live inside `dependencies { implementation("...") }` and `testImplementation("...")`, while `plugins { kotlin("jvm") }` configures the compiler target (e.g., JVM 21).',
    dartCode: `# pubspec.yaml\ndependencies:\n  http: ^1.2.0`,
    kotlinCode: `// build.gradle.kts\ndependencies {\n  implementation("io.ktor:ktor-server-core:3.0.0")\n  testImplementation(kotlin("test"))\n}`,
    gotchas: [
      'Always commit the Gradle wrapper (`gradlew`) so teammates do not depend on a local global Gradle version.',
      'Gradle syncs slower than `dart pub get`—keep plugins minimal.',
    ],
    exercisePrompt:
      'Add `kotlinx-serialization-json` as an `implementation` dependency in a Gradle Kotlin DSL `dependencies` block.',
    starterCode: `dependencies {\n  // TODO\n}`,
    hint: 'Use `implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")`.',
  },
  5006: {
    title: 'Ktor HTTP Services (vs Dart / Node REST APIs)',
    mentalModelAnchor:
      'Ktor routes feel just like Fastify or Shelf/Dart Frog handlers, using Kotlin trailing lambdas and `kotlinx.serialization` for typed JSON.',
    dartComparison:
      'Instead of Fastify schema plugins or Express middleware, Ktor installs features via `install(ContentNegotiation) { json() }` and handles requests inside `routing { get("/path") { ... } }`.',
    kotlinExplanation:
      'Route blocks run inside `suspend` lambdas out of the box, letting you call database repositories or HTTP clients with `call.receive<T>()` and `call.respond(...)` seamlessly.',
    dartCode: `app.get('/health', (req, reply) async {\n  return {'status': 'ok'};\n});`,
    kotlinCode: `routing {\n  get("/health") {\n    call.respond(mapOf("status" to "ok"))\n  }\n}`,
    gotchas: [
      'Forget `install(ContentNegotiation)` and `call.respond(dataClass)` will fail with `NoTransformationFoundException`.',
      'Annotate DTO classes with `@Serializable` from `kotlinx.serialization`.',
    ],
    exercisePrompt:
      'Write a Ktor `post("/api/v1/skills")` handler that receives a `@Serializable` `CreateSkillDto` and responds with `HttpStatusCode.Created`.',
    starterCode: `routing {\n  post("/api/v1/skills") {\n    // TODO\n  }\n}`,
    hint: 'Use `val body = call.receive<CreateSkillDto>()` and `call.respond(HttpStatusCode.Created, body)`.',
  },
  5007: {
    title: 'Jetpack Compose UI (vs Flutter Widgets)',
    mentalModelAnchor:
      'Compose uses the exact declarative state -> UI mental model as Flutter (`UI = f(state)`), replacing `Widget build()` classes with `@Composable` functions and `Modifier` chains.',
    dartComparison:
      'Flutter nests `Padding(child: Column(children: [...]))`; Compose calls `Column(modifier = Modifier.padding(16.dp)) { ... }` and holds local state via `var count by remember { mutableIntStateOf(0) }`.',
    kotlinExplanation:
      'Compose skips re-executing unchanged composables automatically during recomposition, and state hoisting passes `(value, onValueChange)` down just like Flutter callbacks.',
    dartCode: `Column(\n  children: [Text('Clicks: \$count'), ElevatedButton(onPressed: inc, child: Text('Add'))],\n)`,
    kotlinCode: `Column {\n  Text("Clicks: \$count")\n  Button(onClick = { count++ }) { Text("Add") }\n}`,
    gotchas: [
      'Always wrap mutable state inside `remember { mutableStateOf(...) }`—plain `var` resets on every recomposition!',
      'Order matters in `Modifier.padding(8.dp).background(Color.White)` (outside-in), similar to Flutter widget nesting.',
    ],
    exercisePrompt:
      'Write a `@Composable fun CounterCard()` with `remember { mutableIntStateOf(0) }` and a `Button` incrementing the counter.',
    starterCode: `@Composable\nfun CounterCard() {\n  // TODO\n}`,
    hint: 'Use `var count by remember { mutableIntStateOf(0) }` inside `Column { ... }`.',
  },
};

export function buildGenericFallbackPayload(
  skillName: string,
  primaryStack: string,
): MentorPayload {
  return {
    title: `${skillName} — Bridge from ${primaryStack}`,
    mentalModelAnchor: `Anchor ${skillName} onto your ${primaryStack} engineering habits: focus on data flow, type contracts, and error boundaries rather than memorizing boilerplate syntax.`,
    dartComparison: `In ${primaryStack}, you already structure modular components, handle async results, and validate boundaries. Apply those same architectural instincts while adapting to ${skillName}'s idioms.`,
    kotlinExplanation: `Break ${skillName} into three concrete steps: (1) core primitives and configuration, (2) idiomatic error/null handling, and (3) one small testable vertical slice.`,
    dartCode: `// Existing ${primaryStack} mental model\nfinal status = await fetchCheck();`,
    kotlinCode: `// Target ${skillName} idiomatic equivalent\nsuspend fun fetchCheck(): Status = ...`,
    gotchas: [
      `Do not copy ${primaryStack} conventions verbatim when ${skillName} has built-in idioms.`,
      'Write a minimal unit test first to verify behavior before scaling up.',
    ],
    exercisePrompt: `Implement a minimal working example of ${skillName} that solves one concrete sub-task from your current goal and handles an error case cleanly.`,
    starterCode: `// Starter template for ${skillName}\nfun verifyStep(): Boolean {\n  // TODO\n  return true\n}`,
    hint: `Start with the smallest typed interface for ${skillName} and test edge cases.`,
  };
}
