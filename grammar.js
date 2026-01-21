/**
 * @file a tree sitter parser for the TPTP language
 * @author Esteban Morales <esteban.morales@miami.edu>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: "tptp",

extras: $ => [
    $.comment,
    /\s/
  ],

  rules: {
    // <TPTP_file> ::= <TPTP_input>*
    source_file: $ => repeat($.tptp_input),

    // <TPTP_input> ::= <annotated_formula> | <include>
    tptp_input: $ => choice(
      $.annotated_formula,
      $.include_statement
    ),

    // <annotated_formula> ::= <thf_annotated> | <tff_annotated> ...
    annotated_formula: $ => choice(
      $.fof_annotated,
      $.cnf_annotated,
      // Add thf and tff here as you implement them
    ),

    // --- Annotation Structure ---
    // fof(<name>, <role>, <formula> [, <annotations>]).
    fof_annotated: $ => seq(
      'fof',
      '(',
      $.name,
      ',',
      $.formula_role,
      ',',
      $.fof_formula,
      optional(seq(',', $.annotations)),
      ')',
      '.'
    ),

    cnf_annotated: $ => seq(
      'cnf',
      '(',
      $.name,
      ',',
      $.formula_role,
      ',',
      $.cnf_formula,
      optional(seq(',', $.annotations)),
      ')',
      '.'
    ),

    // <formula_role> :== axiom | hypothesis | ...
    formula_role: $ => choice(
      'axiom', 'hypothesis', 'definition', 'assumption', 
      'lemma', 'theorem', 'corollary', 'conjecture', 
      'negated_conjecture', 'plain', 'type', 'unknown'
    ),

    annotations: $ => seq(
      $.source,
      optional($.optional_info)
    ),

    // Placeholder for complex source/info structures to keep grammar simple initially
    source: $ => $.general_term,
    optional_info: $ => seq(',', $.general_list),

    // --- FOF Logic (First Order) ---
    // <fof_formula>
    fof_formula: $ => choice(
      $.fof_binary_formula,
      $.fof_unary_formula,
      $.fof_unitary_formula
    ),

    fof_binary_formula: $ => choice(
      $.fof_binary_nonassoc,
      $.fof_binary_assoc
    ),

    // A <=> B
    fof_binary_nonassoc: $ => prec.left(1, seq(
      $.fof_unit_formula,
      $.nonassoc_connective,
      $.fof_unit_formula
    )),

    // A & B | C
    fof_binary_assoc: $ => prec.left(2, seq(
      $.fof_unit_formula,
      choice('&', '|'),
      $.fof_unit_formula
    )),

    fof_unary_formula: $ => seq(
      '~',
      $.fof_unit_formula
    ),

    fof_unit_formula: $ => choice(
      $.fof_unitary_formula,
      $.fof_unary_formula
    ),

    fof_unitary_formula: $ => choice(
      $.fof_quantified_formula,
      $.fof_atomic_formula,
      seq('(', $.fof_formula, ')')
    ),

    // ! [X, Y] : p(X)
    fof_quantified_formula: $ => seq(
      choice('!', '?'),
      '[',
      commaSep1($.variable),
      ']',
      ':',
      $.fof_unit_formula
    ),

    fof_atomic_formula: $ => choice(
      $._plain_atomic_formula,
      $.fof_defined_infix_formula,
      $.fof_system_atomic_formula
    ),

    _plain_atomic_formula: $ => seq(
      $.atomic_word,
      optional(seq('(', commaSep1($.fof_term), ')'))
    ),
    
    // X = Y or X != Y
    fof_defined_infix_formula: $ => seq(
      $.fof_term,
      $.infix_equality,
      $.fof_term
    ),

    // $distinct(...)
    fof_system_atomic_formula: $ => seq(
      $.system_functor,
      '(', commaSep1($.fof_term), ')'
    ),

    fof_term: $ => choice(
      $.function_term,
      $.variable
    ),

    function_term: $ => seq(
      $.atomic_word,
      optional(seq('(', commaSep1($.fof_term), ')'))
    ),
    
    cnf_formula: $ => choice(
        $.cnf_disjunction,
        seq('(', $.cnf_formula, ')')
    ),
    
    cnf_disjunction: $ => seq(
        $.cnf_literal,
        repeat(seq('|', $.cnf_literal))
    ),
    
    cnf_literal: $ => choice(
        $.fof_atomic_formula,
        seq('~', $.fof_atomic_formula),
        $.fof_infix_unary
    ),
    
    fof_infix_unary: $ => seq(
        $.fof_term,
        '!=',
        $.fof_term
    ),

    // --- Includes ---
    include_statement: $ => seq(
      'include', '(', $.file_name, optional(seq(',', $.formula_selection)), ')', '.'
    ),
    
    formula_selection: $ => choice(
        seq('[', commaSep1($.name), ']'),
        'all' // Simplified
    ),

    // --- Lexical Tokens (The "::-" rules) ---
    
    // Variables start with Uppercase
    variable: $ => /[A-Z][a-zA-Z0-9_]*/,

    // Atomic words: lowercase or single quoted
    atomic_word: $ => choice(
      /[a-z][a-zA-Z0-9_]*/,
      $.single_quoted
    ),
    
    // Distinct objects: "Apple"
    distinct_object: $ => /"[^"]*"/,

    single_quoted: $ => /'[^']*'/,

    name: $ => choice(
      $.atomic_word,
      $.integer
    ),
    
    file_name: $ => $.single_quoted,

    system_functor: $ => /\$\$[a-zA-Z0-9_]+/,
    dollar_word: $ => /\$[a-z][a-zA-Z0-9_]*/,
    
    integer: $ => /[+-]?[0-9]+/,

    infix_equality: $ => '=',

    nonassoc_connective: $ => choice('<=>', '=>', '<=', '<~>', '~|', '~&'),

    // General term for annotations (simplified)
    general_term: $ => choice(
        $.atomic_word,
        $.general_list,
        seq($.atomic_word, '(', commaSep1($.general_term), ')')
    ),
    general_list: $ => seq('[', optional(commaSep1($.general_term)), ']'),

    // Comments: % for line, /* */ for block
    comment: $ => token(choice(
      seq('%', /.*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')
    ))
  }
});




function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}
