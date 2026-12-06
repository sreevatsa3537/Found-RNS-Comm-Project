# FOUND Product Requirements

---

## Overview
FOUND is a campus-focused lost-and-found management platform designed for RNS Institute of Technology (RNSIT), Bangalore. It aims to replace the current fragmented, informal process with a centralized, searchable, and accountable system.

---

## Problem Statement
The current lost-and-found process at RNSIT presents several challenges, which are framed as hypotheses requiring validation:

1. **Fragmented Reporting:** Students, faculty, and staff may find it difficult to report lost items through a centralized system.
2. **Lack of Discoverability:** There may be no reliable platform where found items can be listed for the original owner to discover.
3. **No Systematic Matching:** Lost and found items may not be automatically compared, leading to missed recovery opportunities.
4. **Time-consuming Recovery:** Users may spend significant time manually searching for lost items across various locations.
5. **Unverified Ownership:** There may be no consistent method for verifying ownership claims, potentially leading to disputes.
6. **Lack of Tracking:** Users may not have a clear record of an item's status, from reported to returned.
7. **Limited Accountability:** There may be no transparent record of who reported an item, who holds it, and whether it has been returned.

These hypotheses will be validated through interviews with students, faculty, and staff.

---

## Target Audience

### Primary Users
- **Students**: Report lost items, browse found items, submit claims, and coordinate recoveries.
- **Faculty and Staff**: Report items, facilitate verification, and manage claims.

### Operational Users
- **Campus Administrators**: Oversee reports, review claims, and manage moderation.
- **Security Personnel**: Register found items and coordinate handovers.

### Secondary Users
- **Campus Visitors**: Access a restricted guest workflow for reporting or finding items (Phase 3).

---

## Key Features

### Phase 1: Core Product (MVP)

1. **Item Reporting**
   - Separate flows for lost and found items.
   - Fields: title, category, description, photos, date, time, location, and private details.
   - Ability to edit, close, or update reports.

2. **Search and Discovery**
   - Search by keywords.
   - Filter by category, location, date, and item status.
   - Clean listing pages with essential item information.

3. **Rule-based Potential Match Suggestions**
   - Suggest potential matches based on category, keywords, color, date, and location.
   - Display match confidence without automatic confirmation.

4. **Ownership Claims and Verification**
   - Submit claims with private evidence.
   - Moderator or custodian review.
   - Protect sensitive information.

5. **Recovery and Handover**
   - Coordinate handover between owner and custodian.
   - Record verification and collection.
   - Confirm item as returned only after physical collection is confirmed.

6. **User Dashboard**
   - Overview of lost, found, and claimed items.
   - Notifications and status updates.
   - Recovery history.

7. **Administration Dashboard**
   - Overview of reported items and claims.
   - Manage users and roles.
   - Review reports and suspicious activity.
   - Approve or reject claims.
   - View basic recovery statistics.

8. **Authentication and Access Control**
   - Secure account registration and login.
   - Institutional email verification if infrastructure is available.
   - Role-based permissions, with controlled assignment of administrator and custodian roles.

### Recovery Lifecycles

#### Item Report Lifecycle
- **Reported:** Item is initially reported as lost or found.
- **Potential Match:** System suggests a match based on criteria.
- **Returned:** Item is physically returned, and status is updated.
- **Closed/Withdrawn:** Report is closed or withdrawn by the user.

#### Claim Lifecycle
- **Submitted:** Owner submits a claim with evidence.
- **Under Verification:** Claim is reviewed by moderators or custodians.
- **Approved for Handover:** Claim is approved, and handover is scheduled.
- **Rejected:** Claim is rejected, but the item report remains open.

**Note:** A rejected claim does not automatically close an item report. Multiple claims can be considered independently.

### Handover Rule
**Approved for Handover** does not mean **Returned**. The item becomes **Returned** only after physical collection is confirmed and recorded by an authorized user. This ensures that approval and physical return are explicitly recorded, maintaining separate audit trails.

### Phase 2: Advanced Features
- Automated email and push notifications.
- Advanced matching algorithms.
- QR codes for campus locations.
- Duplicate report detection.
- Enhanced moderation tools.
- Analytics for recovery rates.

### Phase 3: Future Expansion
- Multi-institution support.
- Restricted guest reporting for visitors.
- Physical kiosks.
- Identity verification options.

---

## Non-Negotiable Requirements

1. **Privacy:** Sensitive information must remain private. Public listings must not expose private ownership evidence or contact information.

2. **Security:**
   - Enforce backend authorization.
   - Implement database-level access policies.
   - Ensure secure storage of ownership evidence and images.
   - Maintain auditable administrative actions.

3. **Verification:** Algorithmic matching is not proof of ownership.

4. **Accountability:** Maintain an auditable history of all actions.

5. **Accessibility:** Support keyboard navigation and screen readers.

6. **Performance:** Fast listing discovery and optimized uploads.

7. **Scalability:** Designed for future expansion to multiple institutions.

---

## Assumptions

- **Authentication:** Institutional email verification will be implemented only if the required infrastructure is available.
- **Role Assignment:** Administrator and custodian roles will be assigned carefully, with no self-assignment allowed.
- **Visitor Access:** Visitor reporting workflow is a future enhancement, not part of the MVP.

---

## Unresolved Assumptions

- **Infrastructure Availability:** Confirmation of whether institutional email verification infrastructure is available.
- **User Roles:** Clarification on the process for assigning administrator and custodian roles.

---

## Decisions Needed

- **Matching Criteria:** Define the specific rule-based criteria for Phase 1 matching.
- **Status Transitions:** Outline the workflow for transitioning between recovery statuses.