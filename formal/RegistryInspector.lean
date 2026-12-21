-- A model of metadata checks only; not a model of PDA derivation or chain state.
namespace RegistryInspector

structure Request where
  authority : List UInt8
  minimumSlot : Nat
  deriving DecidableEq

structure Snapshot where
  callerReportsFinalizedMainnet : Bool
  contextSlot : Nat
  wireBytes : Nat
  wireAuthority : List UInt8
  deriving DecidableEq

inductive Result where
  | reject
  | commitmentRecordOnly
  deriving DecidableEq

def admissible (request : Request) (snapshot : Snapshot) : Prop :=
  snapshot.callerReportsFinalizedMainnet = true ∧
  request.minimumSlot ≤ snapshot.contextSlot ∧
  snapshot.wireBytes = 120 ∧ snapshot.wireAuthority = request.authority

instance (r : Request) (s : Snapshot) : Decidable (admissible r s) := by
  unfold admissible
  infer_instance

def inspect (r : Request) (s : Snapshot) : Result :=
  if admissible r s then .commitmentRecordOnly else .reject

-- The inspector has no success outcome that authorizes an action.
def grantsAuthorization : Result → Bool
  | .reject => false
  | .commitmentRecordOnly => false

theorem accepted_metadata (r : Request) (s : Snapshot)
    (h : inspect r s = .commitmentRecordOnly) : admissible r s := by
  by_cases accepted : admissible r s
  · exact accepted
  · simp [inspect, accepted] at h

theorem rejects_wrong_authority (r : Request) (s : Snapshot)
    (h : s.wireAuthority ≠ r.authority) : inspect r s = .reject := by
  have guard : ¬ admissible r s := fun accepted => h accepted.2.2.2
  simp [inspect, guard]

theorem never_authorizes (r : Request) (s : Snapshot) :
    grantsAuthorization (inspect r s) = false := by
  cases inspect r s <;> rfl

#print axioms accepted_metadata
#print axioms rejects_wrong_authority
#print axioms never_authorizes

end RegistryInspector
