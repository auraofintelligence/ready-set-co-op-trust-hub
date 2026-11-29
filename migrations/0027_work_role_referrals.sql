-- Private role briefs and referrals. This migration creates no offers or grants.
CREATE TABLE work_roles (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES member_sites(id),
  host_id TEXT NOT NULL REFERENCES member_accounts(id),
  kind TEXT NOT NULL CHECK (kind IN ('paid','volunteer','placement')),
  status TEXT NOT NULL CHECK (status IN ('draft','open','closed')),
  details TEXT NOT NULL CHECK (json_valid(details)),
  version INTEGER NOT NULL CHECK (version > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  write_id TEXT NOT NULL
);
CREATE INDEX work_roles_catalogue ON work_roles(status, updated_at DESC, id);
CREATE INDEX work_roles_site ON work_roles(site_id, updated_at DESC, id);

CREATE TABLE work_referrals (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES work_roles(id),
  applicant_id TEXT NOT NULL REFERENCES member_accounts(id),
  status TEXT NOT NULL CHECK (status IN ('submitted','more_info','referred','confirmed','declined','withdrawn')),
  consent_version TEXT NOT NULL,
  consented_at TEXT NOT NULL,
  contact TEXT NOT NULL,
  selected_checks TEXT NOT NULL CHECK (json_valid(selected_checks)),
  shared_checks TEXT CHECK (shared_checks IS NULL OR json_valid(shared_checks)),
  review_note TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL CHECK (version > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  write_id TEXT NOT NULL,
  UNIQUE (role_id, applicant_id)
);
CREATE INDEX work_referrals_mine ON work_referrals(applicant_id, updated_at DESC, id);
CREATE INDEX work_referrals_queue ON work_referrals(status, updated_at DESC, id);

CREATE TABLE work_history (
  id TEXT PRIMARY KEY,
  record_type TEXT NOT NULL CHECK (record_type IN ('role','referral')),
  record_id TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES member_accounts(id),
  action TEXT NOT NULL,
  record_version INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  UNIQUE (record_type, record_id, record_version)
);
CREATE TRIGGER work_roles_lock_released_details BEFORE UPDATE OF site_id, host_id, kind, details ON work_roles
WHEN OLD.status <> 'draft'
BEGIN SELECT RAISE(ABORT, 'Create a new draft if the released role changes'); END;
