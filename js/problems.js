/*
 * Problem bank and generators for the alarm challenges.
 *
 * Works in the browser (window.Problems) and in Node (module.exports),
 * so the test suite can verify every code problem with real compilers.
 *
 * Code problem fields:
 *   lang     'java' | 'python'
 *   code     lines shown to the user (1-based line numbers in the UI)
 *   line     the 1-based line that contains the bug
 *   accept   corrected versions of that line (first one is shown as the answer)
 *   pattern  optional regex source, tested against the normalized answer
 *   indent   true if the fix must be indented (Python indentation errors)
 *   error    what the compiler/interpreter reports
 *   hint     nudge shown on request / after a wrong attempt
 *   explain  why it is wrong and why the fix works
 *   wrap     (java, tests only) 'main' = statements inside main(),
 *            'class' = members inside class Main, 'none' = full file
 */
(function (root) {
  'use strict';

  const LEVELS = ['beginner', 'intermediate', 'expert', 'super'];
  const LEVEL_NAMES = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    expert: 'Expert',
    super: 'Super Expert',
  };

  // ---------------------------------------------------------------- Java
  const JAVA = {
    beginner: [
      {
        code: ['String greeting = "Good morning";', 'System.out.println(greeting)'],
        line: 2,
        accept: ['System.out.println(greeting);'],
        error: "error: ';' expected",
        hint: 'Every Java statement has to end with something…',
        explain: 'In Java every statement must end with a semicolon. The compiler reached the end of line 2 and found no ";", so it could not tell where the statement stops.',
        wrap: 'main',
      },
      {
        code: ['int alarms = 3;', 'system.out.println(alarms);'],
        line: 2,
        accept: ['System.out.println(alarms);'],
        error: 'error: package system does not exist',
        hint: 'Java is case-sensitive. Look at the class name.',
        explain: 'Java is case-sensitive. The built-in class is "System" with a capital S. Written in lower case, the compiler thinks "system" is a package name, and no such package exists.',
        wrap: 'main',
      },
      {
        code: ['String name = "Alex;', 'System.out.println("Hi " + name);'],
        line: 1,
        accept: ['String name = "Alex";'],
        error: 'error: unclosed string literal',
        hint: 'Count the quotation marks on line 1.',
        explain: 'A string literal must start and end with a double quote. The closing quote after Alex is missing, so the string runs to the end of the line and the compiler reports an unclosed string literal.',
        wrap: 'main',
      },
      {
        code: ['int hour = 7;', 'if (hour < 8 {', '    System.out.println("Too early!");', '}'],
        line: 2,
        accept: ['if (hour < 8) {'],
        error: "error: ')' expected",
        hint: 'Every opening bracket needs a partner.',
        explain: 'The condition of an if statement must be wrapped in parentheses. The "(" was opened but never closed before the "{", so the compiler expected a ")".',
        wrap: 'main',
      },
      {
        code: ["String mood = 'sleepy';", 'System.out.println(mood);'],
        line: 1,
        accept: ['String mood = "sleepy";'],
        error: 'error: unclosed character literal',
        hint: 'Single quotes and double quotes mean different things in Java.',
        explain: "In Java, single quotes are only for a single char, like 'a'. Text (a String) must use double quotes. 'sleepy' has six characters, so it is not a valid char literal.",
        wrap: 'main',
      },
      {
        code: ['Int count = 0;', 'count = count + 1;', 'System.out.println(count);'],
        line: 1,
        accept: ['int count = 0;', 'Integer count = 0;'],
        error: 'error: cannot find symbol: class Int',
        hint: 'Primitive type names are all lower case.',
        explain: 'The primitive integer type is "int", all lower case. "Int" is not a type that exists, so the compiler cannot find it. (The wrapper class "Integer" would also work.)',
        wrap: 'main',
      },
    ],
    intermediate: [
      {
        code: ['for (int i = 0, i < 3, i++) {', '    System.out.println("Snooze " + i);', '}'],
        line: 1,
        accept: ['for (int i = 0; i < 3; i++) {'],
        error: "error: ';' expected",
        hint: 'What separates the three parts of a for loop header?',
        explain: 'A classic for loop has three parts: initialisation; condition; update. They are separated by semicolons, not commas.',
        wrap: 'main',
      },
      {
        code: ['String alarm = null;', 'if (alarm = null) {', '    System.out.println("No alarm set");', '}'],
        line: 2,
        accept: ['if (alarm == null) {'],
        error: 'error: incompatible types: String cannot be converted to boolean',
        hint: 'Assigning and comparing use different operators.',
        explain: '"=" assigns a value, "==" compares. "alarm = null" is an assignment whose result is a String, but an if condition must be a boolean. Use "==" to compare.',
        wrap: 'main',
      },
      {
        code: ['public static add(int a, int b) {', '    return a + b;', '}'],
        line: 1,
        accept: ['public static int add(int a, int b) {'],
        error: 'error: invalid method declaration; return type required',
        hint: 'What type of value does this method give back?',
        explain: 'Every Java method declaration needs a return type before the method name (or "void" if it returns nothing). This method returns a + b, so the return type is int.',
        wrap: 'class',
      },
      {
        code: [
          'int score = 72;',
          'if (score > 90) {',
          '    System.out.println("A");',
          '} elseif (score > 70) {',
          '    System.out.println("B");',
          '}',
        ],
        line: 4,
        accept: ['} else if (score > 70) {'],
        error: "error: ';' expected",
        hint: 'Java has no "elseif" keyword.',
        explain: 'Java does not have an "elseif" keyword. You chain conditions with "else if" (two words). The compiler read "elseif(...)" as a call to a method named elseif and then expected a semicolon.',
        wrap: 'main',
      },
      {
        code: ['ArrayList<int> times = new ArrayList<>();', 'times.add(7);', 'System.out.println(times);'],
        line: 1,
        accept: [
          'ArrayList<Integer> times = new ArrayList<>();',
          'ArrayList<Integer> times = new ArrayList<Integer>();',
          'List<Integer> times = new ArrayList<>();',
          'List<Integer> times = new ArrayList<Integer>();',
        ],
        error: 'error: unexpected type: required reference, found int',
        hint: 'Generics only work with objects, not primitives.',
        explain: 'Generic type arguments must be reference types. Primitives like int cannot be used. Use the wrapper class Integer instead; autoboxing turns 7 into an Integer for you.',
        wrap: 'main',
      },
      {
        code: ['String day = "Monday";', 'int letters = day.length;', 'System.out.println(letters);'],
        line: 2,
        accept: ['int letters = day.length();'],
        error: 'error: cannot find symbol: variable length',
        hint: 'For Strings, length is a method, not a field.',
        explain: 'Arrays have a length field (arr.length), but String has a length() method. Without the parentheses, Java looks for a field called length on String and does not find one.',
        wrap: 'main',
      },
      {
        code: ['List<String> tasks = new ArrayList<String>;', 'tasks.add("Wake up");', 'System.out.println(tasks);'],
        line: 1,
        accept: ['List<String> tasks = new ArrayList<String>();', 'List<String> tasks = new ArrayList<>();'],
        error: "error: '(' or '[' expected",
        hint: 'Creating an object calls its constructor.',
        explain: '"new" must be followed by a constructor call, which needs parentheses even when there are no arguments: new ArrayList<String>().',
        wrap: 'main',
      },
    ],
    expert: [
      {
        code: [
          'int[] laps = {5, 3, 8};',
          'int total;',
          'for (int lap : laps) {',
          '    total += lap;',
          '}',
          'System.out.println(total);',
        ],
        line: 2,
        accept: ['int total = 0;'],
        error: 'error: variable total might not have been initialized',
        hint: 'What is total before the first +=?',
        explain: 'Local variables in Java get no default value. "total += lap" reads total before anything was ever assigned to it, so the compiler refuses. Start it at 0.',
        wrap: 'main',
      },
      {
        code: ['public static void pause() {', '    Thread.sleep(1000);', '}'],
        line: 1,
        accept: [
          'public static void pause() throws InterruptedException {',
          'public static void pause() throws Exception {',
        ],
        error: 'error: unreported exception InterruptedException; must be caught or declared to be thrown',
        hint: 'Thread.sleep can throw a checked exception.',
        explain: 'Thread.sleep throws InterruptedException, which is a checked exception. Java forces you to either catch it or declare it with "throws" in the method signature. Fixing line 1 declares it.',
        wrap: 'class',
      },
      {
        code: ['int big = 3000000000;', 'System.out.println(big);'],
        line: 1,
        accept: [
          'long big = 3000000000L;',
          'long big = 3000000000l;',
          'long big = 3_000_000_000L;',
          'long big = 3_000_000_000l;',
        ],
        error: 'error: integer number too large',
        hint: 'What is the largest value an int can hold?',
        explain: 'An int holds at most 2,147,483,647. 3,000,000,000 does not fit, and even an int literal that large is illegal. Use a long variable and mark the literal as long with the L suffix.',
        wrap: 'main',
      },
      {
        code: [
          'int day = 2;',
          'String label = switch (day) {',
          '    case 1 -> "Mon";',
          '    case 2 -> "Tue";',
          '    default -> "Other";',
          '}',
          'System.out.println(label);',
        ],
        line: 6,
        accept: ['};'],
        error: "error: ';' expected",
        hint: 'A switch expression here is part of an assignment statement.',
        explain: 'This is a switch expression, not a switch statement: its value is assigned to label. The whole assignment is one statement, so it must end with a semicolon after the closing brace.',
        wrap: 'main',
      },
      {
        code: ['int snoozes = 1;', 'int snoozes = 2;', 'System.out.println(snoozes);'],
        line: 2,
        accept: ['snoozes = 2;'],
        error: 'error: variable snoozes is already defined in method main(String[])',
        hint: 'You only declare a variable once.',
        explain: 'Writing a type before a name declares a new variable. snoozes already exists in this scope, so declaring it again is an error. To change its value, just assign: snoozes = 2;',
        wrap: 'main',
      },
      {
        code: ['interface Shape {', '    double area() {', '        return 0;', '    }', '}'],
        line: 2,
        accept: ['default double area() {', 'static double area() {'],
        error: 'error: interface abstract methods cannot have body',
        hint: 'Interface methods with a body need a special keyword.',
        explain: 'Methods in an interface are abstract by default and cannot have a body. Since Java 8, a method with an implementation must be marked "default" (or static).',
        wrap: 'class',
      },
    ],
    super: [
      {
        code: [
          'static void load(String path) {',
          '    try {',
          '        new FileReader(path).close();',
          '    } catch (IOException | FileNotFoundException e) {',
          '        System.out.println("Could not load");',
          '    }',
          '}',
        ],
        line: 4,
        accept: ['} catch (IOException e) {'],
        error: 'error: Alternatives in a multi-catch statement cannot be related by subclassing',
        hint: 'Look at how these two exception types are related.',
        explain: 'FileNotFoundException is a subclass of IOException, so catching IOException already covers it. Java forbids multi-catch alternatives that are related by inheritance because one is redundant. Catch IOException alone.',
        wrap: 'class',
      },
      {
        code: ['static class Box<T> {', '    T[] items = new T[10];', '}'],
        line: 2,
        accept: ['T[] items = (T[]) new Object[10];'],
        error: 'error: generic array creation',
        hint: 'At runtime, T has been erased.',
        explain: 'Because of type erasure, the JVM does not know what T is at runtime, so "new T[10]" is illegal. The usual workaround is to create an Object[] and cast it to T[] (an unchecked cast the compiler warns about).',
        wrap: 'class',
      },
      {
        code: ['var name = null;', 'name = "Ana";', 'System.out.println(name);'],
        line: 1,
        accept: ['String name = null;', 'Object name = null;', 'String name;'],
        error: "error: cannot infer type for local variable name (variable initializer is 'null')",
        hint: '"var" needs something to infer a type from.',
        explain: '"var" infers the type from the initializer, but null has no useful type. Declare the type explicitly, e.g. String name = null;',
        wrap: 'main',
      },
      {
        code: ['record Alarm(int hour, int minute) {', '    Alarm {', '        this.hour = hour % 24;', '    }', '}'],
        line: 3,
        accept: ['hour = hour % 24;'],
        error: 'error: cannot assign a value to final variable hour',
        hint: 'In a compact constructor, the fields are assigned for you afterwards.',
        explain: 'In a record\'s compact constructor you work with the parameters, not the fields. The fields are assigned automatically at the end. Assigning this.hour directly is not allowed. Reassign the parameter instead: hour = hour % 24;',
        wrap: 'class',
      },
      {
        code: [
          'public class Main {',
          '    class Node {',
          '        int value = 1;',
          '    }',
          '    public static void main(String[] args) {',
          '        Node n = new Node();',
          '        System.out.println(n.value);',
          '    }',
          '}',
        ],
        line: 2,
        accept: ['static class Node {'],
        error: 'error: non-static variable this cannot be referenced from a static context',
        hint: 'An inner class instance belongs to an outer instance.',
        explain: 'A non-static inner class needs an enclosing Main instance, but main() is static, so there is no "this". Making Node a static nested class removes that dependency.',
        wrap: 'none',
      },
      {
        code: ['List<? extends Number> nums = new ArrayList<Integer>();', 'nums.add(5);', 'System.out.println(nums);'],
        line: 1,
        accept: [
          'List<Integer> nums = new ArrayList<Integer>();',
          'List<Integer> nums = new ArrayList<>();',
          'List<? super Integer> nums = new ArrayList<Integer>();',
          'List<Number> nums = new ArrayList<>();',
          'List<Number> nums = new ArrayList<Number>();',
        ],
        error: 'error: incompatible types: int cannot be converted to CAP#1',
        hint: 'Remember PECS: Producer Extends, Consumer Super.',
        explain: '"? extends Number" means "a list of some unknown subtype of Number". The compiler cannot prove 5 fits that unknown type, so add() is forbidden. Use List<Integer>, or "? super Integer" if you only need to write into it.',
        wrap: 'main',
      },
      {
        code: [
          'Object o = "wake";',
          'if (o instanceof String s && s.length() > 2 || s.isEmpty()) {',
          '    System.out.println(s);',
          '}',
        ],
        line: 2,
        accept: ['if (o instanceof String s && (s.length() > 2 || s.isEmpty())) {'],
        error: 'error: cannot find symbol: variable s',
        hint: '&& binds tighter than ||. Where is s definitely bound?',
        explain: '&& binds tighter than ||, so the condition reads (o instanceof String s && s.length() > 2) || s.isEmpty(). In the right side of ||, the pattern may not have matched, so s is not in scope. Add parentheses so every use of s is guarded by the instanceof.',
        wrap: 'main',
      },
    ],
  };

  // -------------------------------------------------------------- Python
  const PYTHON = {
    beginner: [
      {
        code: ['name = "Sam"', 'print "Good morning, " + name'],
        line: 2,
        accept: ['print("Good morning, " + name)', 'print(f"Good morning, {name}")', 'print("Good morning,", name)'],
        error: "SyntaxError: Missing parentheses in call to 'print'",
        hint: 'In Python 3, print is a function.',
        explain: 'In Python 2, print was a statement. In Python 3 it is a function, so its arguments must be in parentheses: print(...).',
      },
      {
        code: ['hour = 6', 'if hour < 7', '    print("Too early!")'],
        line: 2,
        accept: ['if hour < 7:'],
        error: "SyntaxError: expected ':'",
        hint: 'How does Python know where the if header ends?',
        explain: 'Statements that start a block (if, for, while, def, class…) must end with a colon. The colon tells Python that the indented block follows.',
      },
      {
        code: ['def greet(name)', '    return "Hello " + name', '', 'print(greet("Ana"))'],
        line: 1,
        accept: ['def greet(name):'],
        error: "SyntaxError: expected ':'",
        hint: 'Function definitions start a block too.',
        explain: 'A function definition is a block header, so it must end with a colon before the indented body.',
      },
      {
        code: ['city = "Paris', 'print(city)'],
        line: 1,
        accept: ['city = "Paris"'],
        error: 'SyntaxError: unterminated string literal',
        hint: 'Count the quotes.',
        explain: 'A string must be closed with the same kind of quote that opened it. The closing " is missing, so Python reaches the end of the line still inside the string.',
      },
      {
        code: ['alarms = 10', 'if alarms = 10:', '    print("That\'s a lot of alarms")'],
        line: 2,
        accept: ['if alarms == 10:'],
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        hint: 'Assigning vs comparing.',
        explain: '"=" assigns a value; "==" compares two values. An if condition needs a comparison, so use "==".',
      },
      {
        code: ['awake = False', 'if awake:', '    print("Let\'s go!")', 'else', '    print("Wake up!")'],
        line: 4,
        accept: ['else:'],
        error: "SyntaxError: expected ':'",
        hint: 'else starts a block as well.',
        explain: '"else" begins its own block, so like "if" it needs a colon at the end.',
      },
    ],
    intermediate: [
      {
        code: ['def square(n):', 'return n * n', '', 'print(square(4))'],
        line: 2,
        accept: ['    return n * n'],
        indent: true,
        error: "IndentationError: expected an indented block after function definition on line 1",
        hint: 'Python uses whitespace to know what belongs to the function.',
        explain: 'Python uses indentation (not braces) to mark blocks. The body of a function must be indented, usually by 4 spaces. Type the line with spaces in front of it.',
      },
      {
        code: ['total = 42', 'print(f"Total: {total")'],
        line: 2,
        accept: ['print(f"Total: {total}")'],
        error: "SyntaxError: f-string: expecting '}'",
        hint: 'Inside an f-string, braces come in pairs.',
        explain: 'In an f-string, each {expression} must be closed with }. Here the closing brace is missing, so Python cannot tell where the expression ends.',
      },
      {
        code: ['numbers = [1, 2, 3', 'print(sum(numbers))'],
        line: 1,
        accept: ['numbers = [1, 2, 3]'],
        error: "SyntaxError: '[' was never closed",
        hint: 'Brackets come in pairs.',
        explain: 'The list was opened with "[" but never closed. Python keeps reading the next line as part of the list and fails.',
      },
      {
        code: [
          'def alarm(hour, minute=0, label):',
          '    return f"{label} at {hour}:{minute:02d}"',
          '',
          'print(alarm(7, label="Gym"))',
        ],
        line: 1,
        accept: ['def alarm(hour, label, minute=0):', 'def alarm(hour, minute=0, label="Alarm"):'],
        pattern: '^def alarm\\(hour,minute=0,label=.+\\):$',
        error: 'SyntaxError: parameter without a default follows parameter with a default',
        hint: 'Parameters with default values have to come…',
        explain: 'Once a parameter has a default value, every parameter after it must also have one. Otherwise Python cannot tell which positional argument goes where. Move label before minute, or give label a default.',
      },
      {
        code: ['age = 25', 'print("Age: " + age)'],
        line: 2,
        accept: ['print("Age: " + str(age))', 'print(f"Age: {age}")', 'print("Age:", age)'],
        error: 'TypeError: can only concatenate str (not "int") to str',
        hint: 'You cannot add a number to text directly.',
        explain: '"+" between a str and an int is not defined in Python; it will not convert for you. Convert the number with str(age), or use an f-string.',
      },
      {
        code: ['x = -3', 'if x > 0:', '    print("positive")', 'else if x < 0:', '    print("negative")'],
        line: 4,
        accept: ['elif x < 0:'],
        error: "SyntaxError: expected ':'",
        hint: 'Python has a special keyword for else-if.',
        explain: 'Python spells "else if" as the single keyword "elif".',
      },
    ],
    expert: [
      {
        code: ['double = lambda x: return x * 2', 'print(double(5))'],
        line: 1,
        accept: ['double = lambda x: x * 2'],
        error: 'SyntaxError: invalid syntax',
        hint: 'A lambda body is an expression, not a statement.',
        explain: 'A lambda can only contain a single expression, and its value is returned automatically. "return" is a statement, so it is not allowed inside a lambda.',
      },
      {
        code: ['evens = [x for x in range(10) if x % 2 == 0 else 0]', 'print(evens)'],
        line: 1,
        accept: ['evens = [x for x in range(10) if x % 2 == 0]', 'evens = [x if x % 2 == 0 else 0 for x in range(10)]'],
        error: 'SyntaxError: invalid syntax',
        hint: 'A filter "if" and a conditional expression go in different places.',
        explain: 'In a comprehension, a trailing "if" is a filter and cannot have an "else". If you want an if/else to choose the value, it is a conditional expression and goes at the front: [x if cond else 0 for x in ...]. If you just want to filter, drop the else.',
      },
      {
        code: ['items = ["a", "b", "c", "d"]', 'if n = len(items) > 3:', '    print(f"{n} items")'],
        line: 2,
        accept: ['if (n := len(items)) > 3:'],
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        hint: 'Assigning inside a condition needs the walrus operator.',
        explain: 'Plain "=" cannot appear inside an expression. The walrus operator ":=" assigns and returns the value. It must be wrapped in parentheses, otherwise n would get the result of the comparison (True) instead of the length.',
      },
      {
        code: ['try:', '    value = int("abc")', 'except ValueError, e:', '    print("Bad input:", e)'],
        line: 3,
        accept: ['except ValueError as e:'],
        error: 'SyntaxError: multiple exception types must be parenthesized',
        hint: 'That is Python 2 syntax.',
        explain: '"except ValueError, e" is Python 2 syntax. In Python 3 the exception is bound to a name with "as": except ValueError as e:',
      },
      {
        code: ['def wake(name, times=1):', '    return (name + "! ") * times', '', 'print(wake(times=3, "Sam"))'],
        line: 4,
        accept: [
          'print(wake("Sam", times=3))',
          'print(wake("Sam", 3))',
          'print(wake(name="Sam", times=3))',
          'print(wake(times=3, name="Sam"))',
        ],
        error: 'SyntaxError: positional argument follows keyword argument',
        hint: 'Positional arguments must come first.',
        explain: 'In a call, all positional arguments must come before any keyword arguments. Put "Sam" first, or pass it as name="Sam".',
      },
      {
        code: ['y = 2', 'x = 5 if y > 3', 'print(x)'],
        line: 2,
        accept: ['x = 5 if y > 3 else 0'],
        pattern: '^x=5 if y>3 else .+$',
        error: "SyntaxError: expected 'else' after 'if' expression",
        hint: 'A conditional expression always needs both branches.',
        explain: 'A conditional expression "A if cond else B" must always produce a value, so the else part is mandatory.',
      },
      {
        code: [
          'class Animal:',
          '    def __init__(self, name):',
          '        self.name = name',
          '',
          'class Dog(Animal):',
          '    def __init__(self, name):',
          '        super.__init__(name)',
          '',
          'print(Dog("Rex").name)',
        ],
        line: 7,
        accept: ['        super().__init__(name)', '        Animal.__init__(self, name)'],
        error: "TypeError: descriptor '__init__' requires a 'super' object but received a 'str'",
        hint: 'super needs to be called.',
        explain: '"super" by itself is the built-in class. You need super() (called) to get a proxy bound to the current instance, which forwards __init__ to the parent class.',
      },
    ],
    super: [
      {
        code: [
          'import asyncio',
          '',
          'async def fetch():',
          '    return "data"',
          '',
          'def main():',
          '    result = await fetch()',
          '    print(result)',
          '',
          'asyncio.run(main())',
        ],
        line: 6,
        accept: ['async def main():'],
        error: "SyntaxError: 'await' outside async function",
        hint: 'Where is await allowed?',
        explain: '"await" can only be used inside a coroutine defined with "async def". main() is a normal function, so mark it async. asyncio.run() then gets a coroutine as it expects.',
      },
      {
        code: [
          'def clamp(value, /, low, *, high):',
          '    return max(low, min(value, high))',
          '',
          'print(clamp(value=15, low=0, high=10))',
        ],
        line: 4,
        accept: ['print(clamp(15, low=0, high=10))', 'print(clamp(15, 0, high=10))'],
        error: "TypeError: clamp() got some positional-only arguments passed as keyword arguments: 'value'",
        hint: 'What does the "/" in the signature mean?',
        explain: 'Parameters before "/" are positional-only: they cannot be passed by name. Parameters after "*" are keyword-only. So value must be positional, high must be a keyword, and low can be either.',
      },
      {
        code: [
          'class Alarm:',
          '    def __init__(self, hour):',
          '        self._hour = hour',
          '',
          '    @property()',
          '    def hour(self):',
          '        return self._hour',
          '',
          'print(Alarm(7).hour)',
        ],
        line: 5,
        accept: ['    @property'],
        error: "TypeError: 'property' object is not callable",
        hint: 'A decorator is applied to the function. What is being applied here?',
        explain: '"@property()" first calls property() with no arguments, creating an empty property object, then tries to call that object with the function. Property objects are not callable. Use the bare decorator @property.',
      },
      {
        code: [
          'data = [1, 2, 3, 4]',
          'match data:',
          '    case [first, *middle, *rest]:',
          '        print(first)',
        ],
        line: 3,
        accept: ['    case [first, *rest]:', '    case [first, *middle, last]:'],
        pattern: '^case\\[first,\\*\\w+(,\\w+)?\\]:$',
        error: 'SyntaxError: multiple starred names in sequence pattern',
        hint: 'How many starred names can a sequence pattern have?',
        explain: 'A sequence pattern may contain only one starred name. With two, Python cannot decide how to split the items between them. Use a single *rest (optionally followed by fixed names like last).',
      },
      {
        code: [
          'from dataclasses import dataclass, field',
          '',
          '@dataclass',
          'class Playlist:',
          '    name: str',
          '    songs: list = []',
          '',
          'print(Playlist("Morning").songs)',
        ],
        line: 6,
        accept: ['    songs: list = field(default_factory=list)'],
        error: "ValueError: mutable default <class 'list'> for field songs is not allowed: use default_factory",
        hint: 'A single default list would be shared by every instance.',
        explain: 'A default of [] would be one list shared by every Playlist, a classic bug, so dataclasses refuse it. field(default_factory=list) creates a fresh list for each instance.',
      },
      {
        code: ['def log(**kwargs, *args):', '    print(args, kwargs)', '', 'log(1, 2, level="info")'],
        line: 1,
        accept: ['def log(*args, **kwargs):'],
        error: 'SyntaxError: arguments cannot follow var-keyword argument',
        hint: 'The order of parameter kinds is fixed.',
        explain: '**kwargs collects all remaining keyword arguments, so it must be the very last parameter. The order is: positional, *args, keyword-only, **kwargs.',
      },
      {
        code: ['prices = {"apple": 3, "bread": 5}', 'cheap = {k: v for k, v in prices if v < 4}', 'print(cheap)'],
        line: 2,
        accept: ['cheap = {k: v for k, v in prices.items() if v < 4}'],
        error: 'ValueError: too many values to unpack (expected 2)',
        hint: 'What do you get when you iterate over a dict directly?',
        explain: 'Iterating over a dict gives only its keys. Python then tries to unpack the string "apple" into k, v and fails. Use .items() to get (key, value) pairs.',
      },
    ],
  };

  const BANKS = { java: JAVA, python: PYTHON };

  // ----------------------------------------------------------- helpers
  function randInt(lo, hi, rng) {
    return lo + Math.floor((rng || Math.random)() * (hi - lo + 1));
  }

  function fmt(n) {
    return n.toLocaleString('en-US');
  }

  // A number is "boring" if it makes the multiplication trivial (ends in 0, or 11, 111…).
  function interesting(n) {
    return n % 10 !== 0 && !/^1+$/.test(String(n));
  }

  function pick(lo, hi, rng) {
    let n;
    do { n = randInt(lo, hi, rng); } while (!interesting(n));
    return n;
  }

  // ------------------------------------------------------ multiplication
  const MULT_RANGES = {
    beginner: [[2, 9], [2, 9]],
    intermediate: [[12, 99], [3, 9]],
    expert: [[12, 99], [12, 99]],
    super: [[102, 999], [102, 999]],
  };

  function placeParts(n) {
    // 347 -> [300, 40, 7] (zero digits dropped)
    const s = String(n);
    const parts = [];
    for (let i = 0; i < s.length; i++) {
      const d = Number(s[i]);
      if (d) parts.push(d * Math.pow(10, s.length - 1 - i));
    }
    return parts;
  }

  function multExplanation(a, b, level) {
    const p = a * b;
    if (level === 'beginner') {
      if (b > 5) {
        return `Split ${b} into 5 + ${b - 5}: ${a} × 5 = ${a * 5}, and ${a} × ${b - 5} = ${a * (b - 5)}. ` +
          `Add them: ${a * 5} + ${a * (b - 5)} = ${p}.`;
      }
      return `${a} × ${b} means adding ${a} ${b} times: ${Array(b).fill(a).join(' + ')} = ${p}.`;
    }
    // Split the factor with more non-zero digits less often: split the first factor
    // for intermediate (2-digit × 1-digit), otherwise split the second factor.
    const [x, y] = level === 'intermediate' ? [b, a] : [a, b];
    const parts = placeParts(y);
    const partials = parts.map((part) => x * part);
    const steps = parts.map((part, i) => `${fmt(x)} × ${fmt(part)} = ${fmt(partials[i])}`).join('; ');
    return `Break ${fmt(y)} into place values: ${parts.map(fmt).join(' + ')}. ` +
      `Multiply each part by ${fmt(x)}: ${steps}. ` +
      `Add the partial products: ${partials.map(fmt).join(' + ')} = ${fmt(p)}.`;
  }

  function makeMultiplication(level, rng) {
    const [[a1, a2], [b1, b2]] = MULT_RANGES[level];
    const a = pick(a1, a2, rng);
    const b = pick(b1, b2, rng);
    return {
      kind: 'math',
      level,
      id: `math:${a}x${b}`,
      title: 'Multiplication',
      question: `${fmt(a)} × ${fmt(b)}`,
      a, b,
      answer: a * b,
      answerText: fmt(a * b),
      hint: level === 'beginner'
        ? 'Try splitting one number into smaller pieces.'
        : 'Break one number into hundreds, tens and ones, then add the partial products.',
      explain: multExplanation(a, b, level),
    };
  }

  // ------------------------------------------------------- code problems
  const PUNCT = /\s*([()\[\]{},;:.=+\-*/<>!&|%?@^~])\s*/g;

  function normalize(text, lang) {
    let s = String(text)
      .replace(/[‘’‚′]/g, "'") // smart quotes from phone keyboards
      .replace(/[“”„″]/g, '"')
      .replace(/ /g, ' ')
      .replace(/\t/g, '    ')
      .replace(/\s+$/, '');
    const indent = s.match(/^\s*/)[0].length;
    s = s.slice(indent).replace(/\s+/g, ' ').replace(PUNCT, '$1');
    if (lang === 'python') s = s.replace(/'/g, '"');
    return { indent, body: s };
  }

  function checkCode(problem, answer) {
    const a = normalize(answer, problem.lang);
    if (!a.body) return { ok: false, reason: 'empty' };
    const original = normalize(problem.code[problem.line - 1], problem.lang);
    if (a.body === original.body && (!problem.indent || a.indent === original.indent)) {
      return { ok: false, reason: 'unchanged' };
    }
    if (problem.indent && a.indent === 0) {
      return { ok: false, reason: 'indent' };
    }
    const matches = problem.accept.some((acc) => normalize(acc, problem.lang).body === a.body) ||
      (problem.pattern && new RegExp(problem.pattern).test(a.body));
    return { ok: !!matches, reason: matches ? 'ok' : 'wrong' };
  }

  function checkMath(problem, answer) {
    const cleaned = String(answer).replace(/[\s,_.]/g, '');
    if (!cleaned) return { ok: false, reason: 'empty' };
    if (!/^-?\d+$/.test(cleaned)) return { ok: false, reason: 'nan' };
    return { ok: Number(cleaned) === problem.answer, reason: Number(cleaned) === problem.answer ? 'ok' : 'wrong' };
  }

  function check(problem, answer) {
    return problem.kind === 'math' ? checkMath(problem, answer) : checkCode(problem, answer);
  }

  function codeProblem(lang, level, index) {
    const p = BANKS[lang][level][index];
    return Object.assign({}, p, {
      kind: 'code',
      lang,
      level,
      id: `${lang}:${level}:${index}`,
      title: lang === 'java' ? 'Fix the Java error' : 'Fix the Python error',
      // Keep the leading spaces when the indentation itself is the fix.
      answerText: p.indent ? p.accept[0] : p.accept[0].trim(),
    });
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((rng || Math.random)() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * Returns a function next() that hands out a fresh problem each call,
   * never repeating a code problem until the bank for that level runs out.
   * type: 'math' | 'java' | 'python' | 'mixed'
   */
  function createDeck(type, level, rng) {
    const queues = {};
    const usedMath = new Set();
    function nextCode(lang) {
      if (!queues[lang] || queues[lang].length === 0) {
        queues[lang] = shuffle(BANKS[lang][level].map((_, i) => i), rng);
      }
      return codeProblem(lang, level, queues[lang].pop());
    }
    function nextMath() {
      let p;
      let tries = 0;
      do { p = makeMultiplication(level, rng); } while (usedMath.has(p.id) && ++tries < 20);
      usedMath.add(p.id);
      return p;
    }
    return function next() {
      let kind = type;
      if (type === 'mixed') kind = ['math', 'java', 'python'][randInt(0, 2, rng)];
      return kind === 'math' ? nextMath() : nextCode(kind);
    };
  }

  const api = {
    LEVELS, LEVEL_NAMES, BANKS, MULT_RANGES,
    normalize, check, createDeck, makeMultiplication, codeProblem, multExplanation,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Problems = api;
})(typeof self !== 'undefined' ? self : this);
