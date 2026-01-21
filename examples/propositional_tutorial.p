

fof(quiet_then_rest, axiom, 
 quiet => resting 
).

fof(rest_then_peace_and_quiet, axiom, 
resting => (peaceful & quiet)
  ).

fof (peace_then_quiet_or_rest, axiom,
peaceful => (quiet | resting)
).

% cnf(foo, axiom, ~bar | peaceful | baz)

fof (peace_is_quiet, conjecture,
  peaceful <=> quiet
  ).



