import Mathlib.Tactic.Ring

theorem square_add_three (x : ℤ) :
    (x + 3)^2 = x^2 + 6*x + 9 := by
  ring
