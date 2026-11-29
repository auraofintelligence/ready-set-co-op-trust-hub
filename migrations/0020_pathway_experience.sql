CREATE TABLE learning_pathway_experience (
  account_id TEXT NOT NULL REFERENCES member_accounts(id),
  pathway_id TEXT NOT NULL,
  experience TEXT NOT NULL,
  next_step TEXT NOT NULL,
  version TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_id, pathway_id)
);
