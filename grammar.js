/**
 * @file Tree-sitter grammar for mq language
 * @author harehare
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: "mq",

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.identifier,

  conflicts: ($) => [
    [$._expression, $._primary_expr],
    [$._expression, $._operand],
    [$._primary_expr, $.assignment_expr],
    [$.qualified_access],
    [$.try_expr, $._operand],
  ],

  rules: {
    source_file: ($) => repeat($._expr),

    _expr: ($) =>
      choice(
        $.module_expr,
        $.import_expr,
        $.def_expr,
        $.let_expr,
        $.var_expr,
        $.if_expr,
        $.match_expr,
        $.foreach_expr,
        $.while_expr,
        $.until_expr,
        $.unless_expr,
        $.loop_expr,
        $.break_expr,
        $.continue_expr,
        $.yield_expr,
        $.include_expr,
        $.block_expr,
        $._expression
      ),

    // Comments
    comment: (_) => token(seq("#", /.*/)),

    // Module statement
    module_expr: ($) =>
      seq("module", field("name", $.identifier), ":", repeat($._expr), "end"),

    // Import statement
    import_expr: ($) => seq("import", field("path", $.string)),

    // Definition statement
    def_expr: ($) =>
      seq(
        "def",
        field("name", $.identifier),
        optional(field("parameters", $.parameter_list)),
        ":",
        repeat($._expr),
        choice(";", "end")
      ),

    parameter_list: ($) =>
      seq(
        "(",
        optional(
          seq(
            choice($.parameter, $.variadic_parameter),
            repeat(seq(",", choice($.parameter, $.variadic_parameter)))
          )
        ),
        ")"
      ),

    parameter: ($) =>
      seq(
        field("name", $.identifier),
        optional(seq("=", field("default", $._primary_expr)))
      ),

    variadic_parameter: ($) => seq("*", field("name", $.identifier)),

    // Let statement
    let_expr: ($) =>
      prec.right(seq(
        "let",
        field("name", $.identifier),
        "=",
        field("value", $._expression)
      )),

    // Var statement
    var_expr: ($) =>
      prec.right(seq(
        "var",
        field("name", $.identifier),
        "=",
        field("value", $._expression)
      )),

    // Include statement
    include_expr: ($) => seq("include", field("path", $.string)),

    // If statement
    if_expr: ($) =>
      prec.right(seq(
        "if",
        field("condition", $._expression),
        ":",
        field("body", $._primary_expr),
        repeat($.elif_clause),
        optional($.else_clause)
      )),

    elif_clause: ($) =>
      prec.right(seq(
        "elif",
        field("condition", $._expression),
        ":",
        field("body", $._primary_expr)
      )),

    else_clause: ($) =>
      prec.right(seq("else", ":", field("body", $._primary_expr))),

    // Match statement
    match_expr: ($) =>
      seq(
        "match",
        field("value", $._expression),
        ":",
        repeat1($.match_arm),
        "end"
      ),

    match_arm: ($) =>
      seq(
        "|",
        field("pattern", $.pattern),
        optional(field("guard", $.guard)),
        ":",
        field("body", $._primary_expr)
      ),

    guard: ($) => seq("if", $._expression),

    pattern: ($) => choice($.or_pattern, $._base_pattern),

    or_pattern: ($) =>
      seq($._base_pattern, repeat1(seq("||", $._base_pattern))),

    _base_pattern: ($) =>
      choice(
        $.literal_pattern,
        $.type_pattern,
        $.array_pattern,
        $.dict_pattern,
        $.wildcard_pattern,
        $.variable_pattern
      ),

    // Literal patterns: numbers, strings, booleans, none
    literal_pattern: ($) => choice($.number, $.string, $.boolean, $.none),

    // Type patterns: :string, :number, :array, :dict, :bool, :none, :markdown
    type_pattern: (_) =>
      token(
        seq(
          ":",
          choice(
            "string",
            "number",
            "array",
            "dict",
            "bool",
            "none",
            "markdown"
          )
        )
      ),

    // Array patterns: [], [x], [x, y], [first, ...rest]
    array_pattern: ($) =>
      seq(
        "[",
        optional(seq($.pattern_element, repeat(seq(",", $.pattern_element)))),
        "]"
      ),

    pattern_element: ($) => choice($.rest_pattern, $.variable_pattern),

    rest_pattern: ($) => seq("..", field("variable", $.identifier)),

    // Dict patterns: {}, {name, age}
    dict_pattern: ($) =>
      seq(
        "{",
        optional(
          seq(
            field("key", $.identifier),
            repeat(seq(",", field("key", $.identifier)))
          )
        ),
        "}"
      ),

    // Wildcard pattern: _
    wildcard_pattern: (_) => "_",

    // Variable pattern: x
    variable_pattern: ($) => $.identifier,

    // Loop statements
    foreach_expr: ($) =>
      seq(
        "foreach",
        "(",
        field("variable", $.identifier),
        ",",
        field("iterable", $._expression),
        ")",
        ":",
        repeat($._expr),
        choice("end", ";")
      ),

    while_expr: ($) =>
      seq(
        "while",
        field("condition", $._expression),
        ":",
        repeat($._expr),
        "end"
      ),

    // Until loop: repeats while the condition is false (inverse of while)
    until_expr: ($) =>
      seq(
        "until",
        field("condition", $._expression),
        ":",
        repeat($._expr),
        "end"
      ),

    // Unless expression: runs the body only when the condition is false
    unless_expr: ($) =>
      prec.right(seq(
        "unless",
        field("condition", $._expression),
        ":",
        field("body", $._primary_expr)
      )),

    loop_expr: ($) => seq("loop", ":", repeat($._expr), "end"),

    block_expr: ($) => seq("do", repeat($._expr), "end"),

    // Control flow
    break_expr: ($) =>
      prec.right(seq("break", optional(seq(":", $._expression)))),
    continue_expr: (_) => "continue",

    // Generator yield: `yield: expr` yields expr, `yield` alone yields None
    yield_expr: ($) =>
      prec.right(seq("yield", optional(seq(":", $._expression)))),

    // Expressions
    _expression: ($) =>
      choice(
        $.pipe,
        $.as_expr,
        $.assignment_expr,
        $.binary_expr,
        $.unary_expr,
        $.qualified_access,
        $.selector_call_expr,
        $.selector_expr,
        $.call_expr,
        $.try_expr,
        $.array,
        $.dict,
        $.group_expr,
        $.function_expr,
        $.interpolated_string,
        $.env_var,
        $.identifier,
        $.self,
        $.nodes,
        $._literal
      ),

    // Pipe (lowest precedence to allow multi-line pipes)
    pipe: ($) =>
      prec.left(1, seq($._operand, repeat1(seq("|", $._primary_expr)))),

    _primary_expr: ($) => choice($._operand, $.function_expr),

    // Operand on the left of an operator: a lambda is excluded because its unterminated
    // body extends as far right as possible (`fn(x): x + 1` is not `(fn(x): x) + 1`).
    _operand: ($) =>
      choice(
        $.assignment_expr,
        $.binary_expr,
        $.unary_expr,
        $.qualified_access,
        $.selector_call_expr,
        $.selector_expr,
        $.call_expr,
        $.try_expr,
        $.array,
        $.dict,
        $.group_expr,
        $.interpolated_string,
        $.env_var,
        $.identifier,
        $.self,
        $._literal
      ),

    // Binary expressions
    binary_expr: ($) =>
      choice(
        prec.left(6, seq($._operand, "+", choice($._operand, $.function_expr))),
        prec.left(6, seq($._operand, "-", choice($._operand, $.function_expr))),
        prec.left(6, seq($._operand, ">>", choice($._operand, $.function_expr))),
        prec.left(6, seq($._operand, "<<", choice($._operand, $.function_expr))),
        prec.left(7, seq($._operand, "*", choice($._operand, $.function_expr))),
        prec.left(7, seq($._operand, "/", choice($._operand, $.function_expr))),
        prec.left(7, seq($._operand, "%", choice($._operand, $.function_expr))),
        prec.left(8, seq($._operand, "@", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "==", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "!=", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "=~", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "!~", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "<", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, "<=", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, ">", choice($._operand, $.function_expr))),
        prec.left(5, seq($._operand, ">=", choice($._operand, $.function_expr))),
        prec.left(4, seq($._operand, "&&", choice($._operand, $.function_expr))),
        prec.left(2, seq($._operand, "||", choice($._operand, $.function_expr))),
        prec.left(9, seq($._operand, "..", choice($._operand, $.function_expr))),
        prec.left(3, seq($._operand, "??", choice($._operand, $.function_expr)))
      ),

    // Assignment expressions
    assignment_expr: ($) =>
      choice(
        prec.right(0, seq($._operand, "=", $._primary_expr)),
        prec.right(0, seq($._operand, "|=", $._primary_expr)),
        prec.right(0, seq($._operand, "+=", $._primary_expr)),
        prec.right(0, seq($._operand, "-=", $._primary_expr)),
        prec.right(0, seq($._operand, "*=", $._primary_expr)),
        prec.right(0, seq($._operand, "/=", $._primary_expr)),
        prec.right(0, seq($._operand, "%=", $._primary_expr)),
        prec.right(0, seq($._operand, "//=", $._primary_expr))
      ),

    // Unary expressions
    unary_expr: ($) =>
      choice(
        prec(12, seq("!", $._operand)),
        prec(12, seq("-", $._operand))
      ),

    // Qualified access expression (module::function or module::function())
    qualified_access: ($) =>
      choice(
        // With arguments: higher precedence to consume argument_list
        prec.dynamic(
          15,
          seq(
            field("module", $.identifier),
            "::",
            field("function", $.identifier),
            field("arguments", $.argument_list)
          )
        ),
        // Without arguments: lower precedence
        prec.dynamic(
          14,
          seq(
            field("module", $.identifier),
            "::",
            field("function", $.identifier)
          )
        )
      ),

    // Call expression
    call_expr: ($) =>
      prec(
        13,
        seq(
          field("function", $.identifier),
          field("arguments", $.argument_list)
        )
      ),

    argument_list: ($) =>
      seq(
        "(",
        optional(seq($._argument, repeat(seq(",", $._argument)))),
        ")"
      ),

    // Arguments may be a pipe expression (e.g. f(a | upcase, b | downcase)),
    // which implicitly forms a block without needing `do .. end`.
    _argument: ($) => choice($.pipe, $._primary_expr),

    // Selector expression
    selector_expr: ($) =>
      prec.left(
        15,
        choice(
          // Dot-prefixed selectors like .property, ."property", .property.property2, .[], .[][]
          seq(
            ".",
            choice(
              field("property", choice($.identifier, $.string)),
              seq("[", optional(field("index", $._primary_expr)), "]"),
              seq(
                "[",
                field("start", $._primary_expr),
                ":",
                field("end", $._primary_expr),
                "]"
              )
            ),
            repeat(
              choice(
                seq(".", field("property", choice($.identifier, $.string))),
                seq("[", optional(field("index", $._primary_expr)), "]"),
                seq(
                  "[",
                  field("start", $._primary_expr),
                  ":",
                  field("end", $._primary_expr),
                  "]"
                )
              )
            )
          ),
          // Base expression with selectors
          seq(
            field("base", $._primary_expr),
            repeat1(
              choice(
                seq(".", field("property", choice($.identifier, $.string))),
                seq("[", optional(field("index", $._primary_expr)), "]"),
                seq(
                  "[",
                  field("start", $._primary_expr),
                  ":",
                  field("end", $._primary_expr),
                  "]"
                )
              )
            )
          )
        )
      ),

    // Selector call expression: .list(1), .table(1,2), .h(1..2), .code("rust")
    selector_call_expr: ($) =>
      prec(
        16,
        seq(
          field("selector", $.selector_expr),
          field("arguments", $.argument_list)
        )
      ),

    // Function expression
    function_expr: ($) =>
      prec.right(
        seq(
          choice("fn", "->"),
          optional(field("parameters", $.parameter_list)),
          ":",
          repeat1(field("body", $._expr)),
          // The terminator can be omitted when the body is followed by `,`, `)`, `]`, `}` or EOF.
          optional(choice(";", "end"))
        )
      ),

    // Group expression
    group_expr: ($) => seq("(", $._primary_expr, ")"),

    // Array
    array: ($) =>
      seq(
        "[",
        optional(
          seq($._primary_expr, repeat(seq(",", $._primary_expr)), optional(","))
        ),
        "]"
      ),

    // Dictionary
    dict: ($) =>
      seq(
        "{",
        optional(
          seq($.dict_entry, repeat(seq(",", $.dict_entry)), optional(","))
        ),
        "}"
      ),

    dict_entry: ($) =>
      seq(
        field("key", choice($.identifier, $.string)),
        ":",
        field("value", $._primary_expr)
      ),

    // Interpolated string
    interpolated_string: ($) =>
      seq(
        's"',
        repeat(choice($.string_content, $.interpolation, $.escaped_dollar)),
        '"'
      ),

    string_content: (_) => token.immediate(prec(1, /[^"$\\]+/)),

    escaped_dollar: (_) => token.immediate("$$"),

    interpolation: ($) => seq("${", $._primary_expr, "}"),

    // Special identifiers
    self: (_) => "self",
    nodes: (_) => "nodes",

    // Literals
    _literal: ($) => choice($.number, $.string, $.bytes, $.boolean, $.none, $.symbol),

    identifier: (_) => /[a-zA-Z_][a-zA-Z0-9_]*/,

    symbol: (_) => token(seq(":", /[a-zA-Z_][a-zA-Z0-9_]*/)),

    number: (_) => {
      const decimal = /[0-9]+/;
      const float = /[0-9]+\.[0-9]+/;
      return token(choice(float, decimal));
    },

    // Plain string. `\(expr)` embeds an expression, as in jq.
    string: ($) =>
      seq(
        '"',
        repeat(
          choice(
            alias($._plain_string_content, $.string_content),
            $.escape_sequence,
            alias($._backslash_interpolation, $.interpolation)
          )
        ),
        token.immediate('"')
      ),

    _plain_string_content: (_) => token.immediate(prec(1, /[^"\\]+/)),

    // Any escape except `\(`, which starts an interpolation
    escape_sequence: (_) => token.immediate(seq("\\", /[^(]/)),

    _backslash_interpolation: ($) =>
      seq(token.immediate("\\("), $._expression, ")"),

    bytes: (_) =>
      token(seq('b"', repeat(choice(/[^"\\]/, seq("\\", /./))), '"')),

    boolean: (_) => choice("true", "false"),

    none: (_) => "None",

    // Try/catch expression: try: expr  or  try: expr catch: expr  or  try: expr catch(e): expr
    try_expr: ($) =>
      prec.right(seq(
        "try",
        optional(choice(":", "do")),
        field("body", $._primary_expr),
        optional(seq(
          "catch",
          optional(prec.dynamic(1, seq("(", field("binder", $.identifier), ")"))),
          optional(choice(":", "do")),
          field("handler", $._primary_expr)
        ))
      )),

    // As binding: expr as name
    as_expr: ($) =>
      prec.right(1, seq(
        field("value", $._operand),
        "as",
        field("name", $.identifier)
      )),

    // Environment variable: $NAME
    env_var: (_) =>
      token(seq("$", /[a-zA-Z_][a-zA-Z0-9_]*/)),
  },
});
