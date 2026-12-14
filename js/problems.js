/*
 * Problem bank and generators for the alarm challenges.
 *
 * Works in the browser (window.Problems) and in Node (module.exports),
 * so the test suite can verify every code problem with real compilers.
 *
 * Code problem fields:
 *   lang     'java' | 'python'
 *   code     the broken program, one string per line; the user edits all of it
 *   line     the 1-based line that contains the bug
 *   accept   corrected versions of that line (first one is shown as the answer)
 *   pattern  optional regex source, tested against the normalized fixed line
 *   alternatives  optional whole corrected programs that fix it another way
 *   indent   true if the fix is indenting the line (Python indentation errors)
 *   error    what the compiler/interpreter reports
 *   hints    exactly 3, revealed one at a time: what kind of error,
 *            where it is (must name the line), what to change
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
        hints: [
          'Every Java statement has to end with a special character.',
          'Look at the very end of line 2.',
          'Add a semicolon at the end of line 2: System.out.println(greeting);',
        ],
        explain: 'In Java every statement must end with a semicolon. The compiler reached the end of line 2 and found no ";", so it could not tell where the statement stops.',
        wrap: 'main',
      },
      {
        code: ['int alarms = 3;', 'system.out.println(alarms);'],
        line: 2,
        accept: ['System.out.println(alarms);'],
        error: 'error: package system does not exist',
        hints: [
          'Java is case-sensitive: System and system are different names.',
          'The problem is on line 2, in the class name before .out.',
          'Change \'system\' to \'System\' (capital S) on line 2.',
        ],
        explain: 'Java is case-sensitive. The built-in class is "System" with a capital S. Written in lower case, the compiler thinks "system" is a package name, and no such package exists.',
        wrap: 'main',
      },
      {
        code: ['String name = "Alex;', 'System.out.println("Hi " + name);'],
        line: 1,
        accept: ['String name = "Alex";'],
        error: 'error: unclosed string literal',
        hints: [
          'Text (a String) must be wrapped in a pair of double quotes.',
          'Count the quotation marks on line 1.',
          'Add the missing closing " after Alex on line 1.',
        ],
        explain: 'A string literal must start and end with a double quote. The closing quote after Alex is missing, so the string runs to the end of the line and the compiler reports an unclosed string literal.',
        wrap: 'main',
      },
      {
        code: ['int hour = 7;', 'if (hour < 8 {', '    System.out.println("Too early!");', '}'],
        line: 2,
        accept: ['if (hour < 8) {'],
        error: "error: ')' expected",
        hints: [
          'Every opening bracket needs a matching closing bracket.',
          'Check the brackets around the if condition on line 2.',
          'Close the condition with ) before the { on line 2: if (hour < 8) {',
        ],
        explain: 'The condition of an if statement must be wrapped in parentheses. The "(" was opened but never closed before the "{", so the compiler expected a ")".',
        wrap: 'main',
      },
      {
        code: ["String mood = 'sleepy';", 'System.out.println(mood);'],
        line: 1,
        accept: ['String mood = "sleepy";'],
        error: 'error: unclosed character literal',
        hints: [
          'In Java, single quotes and double quotes mean different things.',
          'Look at the quotes around the text on line 1.',
          'Single quotes are only for one character. Use double quotes on line 1: "sleepy"',
        ],
        explain: "In Java, single quotes are only for a single char, like 'a'. Text (a String) must use double quotes. 'sleepy' has six characters, so it is not a valid char literal.",
        wrap: 'main',
      },
      {
        code: ['Int count = 0;', 'count = count + 1;', 'System.out.println(count);'],
        line: 1,
        accept: ['int count = 0;', 'Integer count = 0;'],
        error: 'error: cannot find symbol: class Int',
        hints: [
          'Java\'s primitive type names are all lower case.',
          'The type name on line 1 doesn\'t exist.',
          'Change \'Int\' to \'int\' on line 1.',
        ],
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
        hints: [
          'A classic for loop header has three parts: start, condition and update.',
          'Look at what separates those three parts on line 1.',
          'Use semicolons, not commas, on line 1: for (int i = 0; i < 3; i++) {',
        ],
        explain: 'A classic for loop has three parts: initialisation; condition; update. They are separated by semicolons, not commas.',
        wrap: 'main',
      },
      {
        code: ['String alarm = null;', 'if (alarm = null) {', '    System.out.println("No alarm set");', '}'],
        line: 2,
        accept: ['if (alarm == null) {', 'if (null == alarm) {'],
        error: 'error: incompatible types: String cannot be converted to boolean',
        hints: [
          'Assigning a value and comparing two values use different operators.',
          'Look at the operator inside the if condition on line 2.',
          'Compare with == on line 2: if (alarm == null) {',
        ],
        explain: '"=" assigns a value, "==" compares. "alarm = null" is an assignment whose result is a String, but an if condition must be a boolean. Use "==" to compare.',
        wrap: 'main',
      },
      {
        code: ['public static add(int a, int b) {', '    return a + b;', '}'],
        line: 1,
        accept: ['public static int add(int a, int b) {'],
        error: 'error: invalid method declaration; return type required',
        hints: [
          'Every method declaration says what type of value it returns.',
          'Line 1 declares the method. Something is missing before the name add.',
          'add returns a + b, which is an int. Write int between static and add on line 1.',
        ],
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
        hints: [
          'Java has no single keyword for \'else if\'.',
          'Look at how the second condition starts on line 4.',
          'Split \'elseif\' into two words on line 4: } else if (score > 70) {',
        ],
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
        hints: [
          'Generic types like ArrayList<...> only accept objects, not primitive types.',
          'Look at the type inside the angle brackets on line 1.',
          'Use the wrapper class Integer instead of int on line 1: ArrayList<Integer>',
        ],
        explain: 'Generic type arguments must be reference types. Primitives like int cannot be used. Use the wrapper class Integer instead; autoboxing turns 7 into an Integer for you.',
        wrap: 'main',
      },
      {
        code: ['String day = "Monday";', 'int letters = day.length;', 'System.out.println(letters);'],
        line: 2,
        accept: ['int letters = day.length();'],
        error: 'error: cannot find symbol: variable length',
        hints: [
          'Arrays have a length field, but String does it differently.',
          'Look at how the length of day is read on line 2.',
          'For a String, length is a method. Add parentheses on line 2: day.length()',
        ],
        explain: 'Arrays have a length field (arr.length), but String has a length() method. Without the parentheses, Java looks for a field called length on String and does not find one.',
        wrap: 'main',
      },
      {
        code: ['List<String> tasks = new ArrayList<String>;', 'tasks.add("Wake up");', 'System.out.println(tasks);'],
        line: 1,
        accept: ['List<String> tasks = new ArrayList<String>();', 'List<String> tasks = new ArrayList<>();'],
        error: "error: '(' or '[' expected",
        hints: [
          'Creating an object with new calls its constructor.',
          'Look at the end of the new expression on line 1.',
          'A constructor call needs parentheses on line 1: new ArrayList<String>()',
        ],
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
        hints: [
          'Local variables in Java get no default value.',
          'Line 2 declares total. What is its value the first time += runs?',
          'Give total a starting value on line 2: int total = 0;',
        ],
        explain: 'Local variables in Java get no default value. "total += lap" reads total before anything was ever assigned to it, so the compiler refuses. Start it at 0.',
        wrap: 'main',
      },
      {
        code: ['public static void pause() {', '    Thread.sleep(1000);', '}'],
        // Catching the exception instead of declaring it also fixes it.
        alternatives: ['InterruptedException', 'Exception'].flatMap((ex) =>
          ['', 'Thread.currentThread().interrupt();', 'e.printStackTrace();'].map((body) => [
            'public static void pause() {',
            '    try {',
            '        Thread.sleep(1000);',
            `    } catch (${ex} e) {`,
          ].concat(body ? ['        ' + body] : [], ['    }', '}']))),
        line: 1,
        accept: [
          'public static void pause() throws InterruptedException {',
          'public static void pause() throws Exception {',
        ],
        error: 'error: unreported exception InterruptedException; must be caught or declared to be thrown',
        hints: [
          'Thread.sleep can throw InterruptedException, which is a checked exception.',
          'A checked exception must be caught or declared. Declaring it happens in the method signature on line 1.',
          'Add throws InterruptedException before the { on line 1.',
        ],
        explain: 'Thread.sleep throws InterruptedException, which is a checked exception. Java forces you to either declare it with "throws" in the method signature (line 1), or catch it with try/catch around the call.',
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
        hints: [
          'An int can hold at most 2,147,483,647.',
          'The type and the number on line 1 don\'t fit together.',
          'Use a long, and mark the number as a long with L, on line 1: long big = 3000000000L;',
        ],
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
        hints: [
          'This switch produces a value that is assigned to label, so the whole assignment is one statement.',
          'Look at how the switch ends on line 6.',
          'Statements end with a semicolon: line 6 should be };',
        ],
        explain: 'This is a switch expression, not a switch statement: its value is assigned to label. The whole assignment is one statement, so it must end with a semicolon after the closing brace.',
        wrap: 'main',
      },
      {
        code: ['int snoozes = 1;', 'int snoozes = 2;', 'System.out.println(snoozes);'],
        line: 2,
        accept: ['snoozes = 2;'],
        error: 'error: variable snoozes is already defined in method main(String[])',
        hints: [
          'A variable can only be declared once in the same scope.',
          'Line 2 declares snoozes a second time.',
          'Drop the type on line 2 to just assign a new value: snoozes = 2;',
        ],
        explain: 'Writing a type before a name declares a new variable. snoozes already exists in this scope, so declaring it again is an error. To change its value, just assign: snoozes = 2;',
        wrap: 'main',
      },
      {
        code: ['interface Shape {', '    double area() {', '        return 0;', '    }', '}'],
        line: 2,
        accept: ['default double area() {', 'static double area() {'],
        error: 'error: interface abstract methods cannot have body',
        hints: [
          'Methods in an interface are abstract by default, so they can\'t have a body.',
          'The method declared on line 2 has a body.',
          'Since Java 8, a method with a body is marked default. Line 2: default double area() {',
        ],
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
        hints: [
          'In a multi-catch (A | B), the two types must not be related by inheritance.',
          'Check how the two exception types on line 4 are related.',
          'FileNotFoundException is a subclass of IOException, so it\'s redundant. Catch only IOException on line 4.',
        ],
        explain: 'FileNotFoundException is a subclass of IOException, so catching IOException already covers it. Java forbids multi-catch alternatives that are related by inheritance because one is redundant. Catch IOException alone.',
        wrap: 'class',
      },
      {
        code: ['static class Box<T> {', '    T[] items = new T[10];', '}'],
        line: 2,
        accept: ['T[] items = (T[]) new Object[10];'],
        error: 'error: generic array creation',
        hints: [
          'Because of type erasure, T is unknown at runtime.',
          'Line 2 tries to create an array of T.',
          'Create an Object array and cast it on line 2: (T[]) new Object[10]',
        ],
        explain: 'Because of type erasure, the JVM does not know what T is at runtime, so "new T[10]" is illegal. The usual workaround is to create an Object[] and cast it to T[] (an unchecked cast the compiler warns about).',
        wrap: 'class',
      },
      {
        code: ['var name = null;', 'name = "Ana";', 'System.out.println(name);'],
        line: 1,
        accept: ['String name = null;', 'Object name = null;', 'String name;'],
        error: "error: cannot infer type for local variable name (variable initializer is 'null')",
        hints: [
          'var works out the variable\'s type from its starting value.',
          'Line 1: what type could Java work out from null?',
          'Write the type explicitly on line 1: String name = null;',
        ],
        explain: '"var" infers the type from the initializer, but null has no useful type. Declare the type explicitly, e.g. String name = null;',
        wrap: 'main',
      },
      {
        code: ['record Alarm(int hour, int minute) {', '    Alarm {', '        this.hour = hour % 24;', '    }', '}'],
        line: 3,
        accept: ['hour = hour % 24;'],
        error: 'error: cannot assign a value to final variable hour',
        hints: [
          'In a record\'s compact constructor, the fields are assigned automatically at the end.',
          'Line 3 assigns the field directly through this.hour.',
          'Reassign the parameter instead of the field on line 3: hour = hour % 24;',
        ],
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
        hints: [
          'An inner (non-static) class instance needs an instance of the outer class.',
          'main is static, so there is no Main instance. The class declared on line 2 has to change.',
          'Make Node a static nested class on line 2: static class Node {',
        ],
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
        hints: [
          'Remember PECS: Producer Extends, Consumer Super.',
          'The list type declared on line 1 doesn\'t allow adding elements.',
          'Use a type you can add an Integer to on line 1, e.g. List<Integer> nums = new ArrayList<>();',
        ],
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
        hints: [
          '&& binds tighter than ||.',
          'On line 2, s is used where the instanceof check may have failed.',
          'Add parentheses on line 2 so every use of s is guarded: o instanceof String s && (s.length() > 2 || s.isEmpty())',
        ],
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
        hints: [
          'In Python 3, print is a function.',
          'Look at how print is called on line 2.',
          'Function arguments go in parentheses on line 2: print("Good morning, " + name)',
        ],
        explain: 'In Python 2, print was a statement. In Python 3 it is a function, so its arguments must be in parentheses: print(...).',
      },
      {
        code: ['hour = 6', 'if hour < 7', '    print("Too early!")'],
        line: 2,
        accept: ['if hour < 7:'],
        error: "SyntaxError: expected ':'",
        hints: [
          'Statements that start a block (if, for, def…) end with a special character.',
          'Look at the end of the if statement on line 2.',
          'Add a colon at the end of line 2: if hour < 7:',
        ],
        explain: 'Statements that start a block (if, for, while, def, class…) must end with a colon. The colon tells Python that the indented block follows.',
      },
      {
        code: ['def greet(name)', '    return "Hello " + name', '', 'print(greet("Ana"))'],
        line: 1,
        accept: ['def greet(name):'],
        error: "SyntaxError: expected ':'",
        hints: [
          'A function definition starts a block too.',
          'Look at the end of line 1.',
          'Add a colon at the end of line 1: def greet(name):',
        ],
        explain: 'A function definition is a block header, so it must end with a colon before the indented body.',
      },
      {
        code: ['city = "Paris', 'print(city)'],
        line: 1,
        accept: ['city = "Paris"'],
        error: 'SyntaxError: unterminated string literal',
        hints: [
          'A string must be closed with the same kind of quote that opened it.',
          'Count the quotation marks on line 1.',
          'Add the closing " after Paris on line 1.',
        ],
        explain: 'A string must be closed with the same kind of quote that opened it. The closing " is missing, so Python reaches the end of the line still inside the string.',
      },
      {
        code: ['alarms = 10', 'if alarms = 10:', '    print("That\'s a lot of alarms")'],
        line: 2,
        accept: ['if alarms == 10:'],
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        hints: [
          'Assigning and comparing use different operators.',
          'Look at the operator in the if condition on line 2.',
          'Compare with == on line 2: if alarms == 10:',
        ],
        explain: '"=" assigns a value; "==" compares two values. An if condition needs a comparison, so use "==".',
      },
      {
        code: ['awake = False', 'if awake:', '    print("Let\'s go!")', 'else', '    print("Wake up!")'],
        line: 4,
        accept: ['else:'],
        error: "SyntaxError: expected ':'",
        hints: [
          'else starts its own block, just like if.',
          'Look at the end of line 4.',
          'Add a colon after else on line 4: else:',
        ],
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
        hints: [
          'Python uses indentation, not braces, to know what belongs to a function.',
          'Line 2 is the body of the function, but it starts at the left edge.',
          'Indent line 2: put 4 spaces (or press Tab) at the start of the line.',
        ],
        explain: 'Python uses indentation (not braces) to mark blocks. The body of a function must be indented, usually by 4 spaces. Type the line with spaces in front of it.',
      },
      {
        code: ['total = 42', 'print(f"Total: {total")'],
        line: 2,
        accept: ['print(f"Total: {total}")'],
        error: "SyntaxError: f-string: expecting '}'",
        hints: [
          'Inside an f-string, every { needs a matching }.',
          'Look at the braces inside the f-string on line 2.',
          'Close the expression after total on line 2: {total}',
        ],
        explain: 'In an f-string, each {expression} must be closed with }. Here the closing brace is missing, so Python cannot tell where the expression ends.',
      },
      {
        code: ['numbers = [1, 2, 3', 'print(sum(numbers))'],
        line: 1,
        accept: ['numbers = [1, 2, 3]'],
        error: "SyntaxError: '[' was never closed",
        hints: [
          'Brackets come in pairs.',
          'The list started on line 1 is never closed.',
          'Add ] at the end of line 1: numbers = [1, 2, 3]',
        ],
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
        hints: [
          'Once a parameter has a default value, every parameter after it needs one too.',
          'Look at the order of the parameters on line 1.',
          'On line 1, move label before minute: def alarm(hour, label, minute=0):',
        ],
        explain: 'Once a parameter has a default value, every parameter after it must also have one. Otherwise Python cannot tell which positional argument goes where. Move label before minute, or give label a default.',
      },
      {
        code: ['age = 25', 'print("Age: " + age)'],
        line: 2,
        accept: ['print("Age: " + str(age))', 'print(f"Age: {age}")', 'print("Age:", age)'],
        error: 'TypeError: can only concatenate str (not "int") to str',
        hints: [
          'Python won\'t turn a number into text automatically.',
          'On line 2, + joins a string and the int age.',
          'Convert the number on line 2 with str(age), or use an f-string.',
        ],
        explain: '"+" between a str and an int is not defined in Python; it will not convert for you. Convert the number with str(age), or use an f-string.',
      },
      {
        code: ['x = -3', 'if x > 0:', '    print("positive")', 'else if x < 0:', '    print("negative")'],
        line: 4,
        accept: ['elif x < 0:'],
        error: "SyntaxError: expected ':'",
        hints: [
          'Python spells \'else if\' as one keyword.',
          'Look at how the second condition starts on line 4.',
          'Replace \'else if\' with \'elif\' on line 4: elif x < 0:',
        ],
        explain: 'Python spells "else if" as the single keyword "elif".',
      },
    ],
    expert: [
      {
        code: ['double = lambda x: return x * 2', 'print(double(5))'],
        line: 1,
        accept: ['double = lambda x: x * 2'],
        error: 'SyntaxError: invalid syntax',
        hints: [
          'A lambda\'s body is a single expression, and its value is returned automatically.',
          'Line 1 has a statement inside the lambda.',
          'Remove return on line 1: lambda x: x * 2',
        ],
        explain: 'A lambda can only contain a single expression, and its value is returned automatically. "return" is a statement, so it is not allowed inside a lambda.',
      },
      {
        code: ['evens = [x for x in range(10) if x % 2 == 0 else 0]', 'print(evens)'],
        line: 1,
        accept: ['evens = [x for x in range(10) if x % 2 == 0]', 'evens = [x if x % 2 == 0 else 0 for x in range(10)]'],
        error: 'SyntaxError: invalid syntax',
        hints: [
          'In a comprehension, an if at the end is a filter and can\'t have an else.',
          'Look at the if … else on line 1.',
          'On line 1, either drop \'else 0\' to filter, or move \'x if x % 2 == 0 else 0\' to the front, before for.',
        ],
        explain: 'In a comprehension, a trailing "if" is a filter and cannot have an "else". If you want an if/else to choose the value, it is a conditional expression and goes at the front: [x if cond else 0 for x in ...]. If you just want to filter, drop the else.',
      },
      {
        code: ['items = ["a", "b", "c", "d"]', 'if n = len(items) > 3:', '    print(f"{n} items")'],
        line: 2,
        accept: ['if (n := len(items)) > 3:'],
        error: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        hints: [
          'A plain = can\'t be used inside an expression.',
          'Line 2 tries to assign n inside the if condition.',
          'Use the walrus operator, in parentheses, on line 2: if (n := len(items)) > 3:',
        ],
        explain: 'Plain "=" cannot appear inside an expression. The walrus operator ":=" assigns and returns the value. It must be wrapped in parentheses, otherwise n would get the result of the comparison (True) instead of the length.',
      },
      {
        code: ['try:', '    value = int("abc")', 'except ValueError, e:', '    print("Bad input:", e)'],
        line: 3,
        accept: ['except ValueError as e:'],
        error: 'SyntaxError: multiple exception types must be parenthesized',
        hints: [
          'This is how Python 2 caught exceptions.',
          'Look at how the exception is given a name on line 3.',
          'Bind the exception with as on line 3: except ValueError as e:',
        ],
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
        hints: [
          'In a call, positional arguments must come before keyword arguments.',
          'Look at the order of the arguments in the call on line 4.',
          'Put "Sam" first on line 4: wake("Sam", times=3)',
        ],
        explain: 'In a call, all positional arguments must come before any keyword arguments. Put "Sam" first, or pass it as name="Sam".',
      },
      {
        code: ['y = 2', 'x = 5 if y > 3', 'print(x)'],
        line: 2,
        accept: ['x = 5 if y > 3 else 0'],
        pattern: '^x=5 if y>3 else .+$',
        error: "SyntaxError: expected 'else' after 'if' expression",
        hints: [
          'A conditional expression, A if condition else B, always needs both parts.',
          'The expression on line 2 is missing a part.',
          'Add an else value at the end of line 2, e.g. else 0',
        ],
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
        hints: [
          'super is a built-in that has to be called to reach the parent class.',
          'Look at how super is used on line 7.',
          'Call it with parentheses on line 7: super().__init__(name)',
        ],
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
        hints: [
          'await only works inside a coroutine.',
          'main uses await, but the function defined on line 6 is a normal function.',
          'Make main a coroutine on line 6: async def main():',
        ],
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
        hints: [
          'In a signature, parameters before / are positional-only and those after * are keyword-only.',
          'Look at how value is passed in the call on line 4.',
          'Pass value by position on line 4: clamp(15, low=0, high=10)',
        ],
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
        hints: [
          'A decorator is applied to the function defined right below it.',
          'Look closely at the decorator on line 5.',
          'Use the bare decorator, without parentheses, on line 5: @property',
        ],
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
        hints: [
          'A sequence pattern can contain only one starred name.',
          'The case pattern on line 3 has two.',
          'Keep a single starred name on line 3, e.g. case [first, *rest]:',
        ],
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
        hints: [
          'A default of [] would be one list shared by every instance, so dataclasses refuse it.',
          'Look at the default value of songs on line 6.',
          'Use field(default_factory=list) on line 6. field is already imported.',
        ],
        explain: 'A default of [] would be one list shared by every Playlist, a classic bug, so dataclasses refuse it. field(default_factory=list) creates a fresh list for each instance.',
      },
      {
        code: ['def log(**kwargs, *args):', '    print(args, kwargs)', '', 'log(1, 2, level="info")'],
        line: 1,
        accept: ['def log(*args, **kwargs):'],
        error: 'SyntaxError: arguments cannot follow var-keyword argument',
        hints: [
          'The order of the kinds of parameters in a signature is fixed.',
          'Look at the order of *args and **kwargs on line 1.',
          '**kwargs must come last on line 1: def log(*args, **kwargs):',
        ],
        explain: '**kwargs collects all remaining keyword arguments, so it must be the very last parameter. The order is: positional, *args, keyword-only, **kwargs.',
      },
      {
        code: ['prices = {"apple": 3, "bread": 5}', 'cheap = {k: v for k, v in prices if v < 4}', 'print(cheap)'],
        line: 2,
        accept: ['cheap = {k: v for k, v in prices.items() if v < 4}'],
        error: 'ValueError: too many values to unpack (expected 2)',
        hints: [
          'Iterating over a dict directly gives only its keys.',
          'Line 2 tries to unpack each item into k and v.',
          'Iterate over key/value pairs on line 2: prices.items()',
        ],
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

  /**
   * Splits code into its non-blank lines. For Python each line also gets its block
   * depth, worked out the way Python does, so 2-space and 4-space indentation are
   * treated alike. A line that dedents to a level that was never opened is marked bad.
   */
  function parseLines(text, lang) {
    const out = [];
    const stack = [0];
    String(text).replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
      const n = normalize(raw, lang);
      if (!n.body) return;
      let level = 0;
      let bad = false;
      if (lang === 'python') {
        let popped = false;
        while (n.indent < stack[stack.length - 1]) { stack.pop(); popped = true; }
        if (n.indent > stack[stack.length - 1]) {
          if (popped) bad = true; // dedent that doesn't line up with any outer block
          stack.push(n.indent);
        }
        level = stack.length - 1;
      }
      out.push({ src: i + 1, level, body: n.body, key: bad ? '!' + n.body : level + '|' + n.body });
    });
    return out;
  }

  // One string per program, equal for programs that differ only in formatting.
  // Java ignores line breaks entirely; Python keeps lines and block depth.
  function canonical(entries, lang) {
    if (lang === 'java') return normalize(entries.map((e) => e.body).join(' '), lang).body;
    return entries.map((e) => e.key).join('\n');
  }

  /** The program with the bug line replaced by {@code fix} (default: the first accepted fix). */
  function solutionLines(problem, fix) {
    const f = fix === undefined ? problem.accept[0] : fix;
    const lines = problem.code.slice();
    const indent = lines[problem.line - 1].match(/^\s*/)[0];
    // Fixes for indentation bugs carry their own indent; others reuse the original one.
    lines[problem.line - 1] = problem.indent ? f : indent + f.trim();
    return lines;
  }

  /**
   * Checks a whole edited program. Accepted when it matches the broken program with the
   * bug line fixed (any accepted fix, or the pattern) and nothing else changed, or one of
   * the alternative programs, ignoring formatting.
   * Reasons: ok, empty, unchanged, wrong, indent (right fix, wrong indentation),
   * extra (right fix, but other lines changed too; `lines` lists them).
   */
  function checkCode(problem, answer) {
    const lang = problem.lang;
    const ans = parseLines(answer, lang);
    if (!ans.length) return { ok: false, reason: 'empty' };
    const orig = parseLines(problem.code.join('\n'), lang);
    const canon = canonical(ans, lang);
    if (canon === canonical(orig, lang)) return { ok: false, reason: 'unchanged' };

    const programs = problem.accept.map((f) => solutionLines(problem, f)).concat(problem.alternatives || []);
    if (programs.some((lines) => canonical(parseLines(lines.join('\n'), lang), lang) === canon)) {
      return { ok: true, reason: 'ok' };
    }

    // Line by line, when the answer still has the same lines as the original.
    if (ans.length !== orig.length) return { ok: false, reason: 'wrong' };
    const bug = orig.findIndex((e) => e.src === problem.line);
    const expectedLevel = parseLines(solutionLines(problem).join('\n'), lang)[bug].level;
    const others = [];
    ans.forEach((e, i) => { if (i !== bug && e.key !== orig[i].key) others.push(orig[i].src); });
    const line = ans[bug];
    const bodyOk = problem.accept.some((f) => normalize(f, lang).body === line.body) ||
      (!!problem.pattern && new RegExp(problem.pattern).test(line.body));
    if (!bodyOk) return { ok: false, reason: 'wrong' };
    const levelOk = line.key[0] !== '!' && line.level === expectedLevel;
    // "extra" only when the bug line really is fixed, indentation included.
    if (others.length) return levelOk ? { ok: false, reason: 'extra', lines: others } : { ok: false, reason: 'wrong' };
    if (!levelOk) return { ok: false, reason: 'indent' };
    return { ok: true, reason: 'ok' };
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
      solution: solutionLines(p).join('\n'),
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
    normalize, check, createDeck, makeMultiplication, codeProblem, multExplanation, solutionLines,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Problems = api;
})(typeof self !== 'undefined' ? self : this);
