---
kind: profile
---

Break Compliance writes: the admin review sends a decision for every attestation, including non-violation rests (selectedReasonKey null, waiverApproved null), all three premium counts and the Admin Note (required when a detected violation is denied a premium). Refresh detail first, pass its expectedState unchanged, submit once, read back; status_unknown is read back and never resent without new approval. Starting Employee Review only records a date and messages no one; completing needs both dates and a nonblank summary and finalizes; bypass needs a reason when violations exist; reopen is the only step after finalization. Employee Review dates are regional yyyy-MM-dd (the earlier UTC-timestamp workaround is retired).
