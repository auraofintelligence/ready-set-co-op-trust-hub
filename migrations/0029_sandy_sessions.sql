-- Sandy Sports course drafts based on the proposal, sport guides and founding court-day materials.
INSERT INTO learning_categories (id, name, position)
VALUES ('sandy-sessions', 'Sandy Sports sessions & outreach', 12)
ON CONFLICT (id) DO NOTHING;

INSERT INTO learning_courses (id, category_id, site_id, provider_name) VALUES
  ('sandy-founding-court-days', 'sandy-sessions', 'sandy-sports-training', 'Sandy Sports'),
  ('sandy-beginner-sand-sessions', 'sandy-sessions', 'sandy-sports-training', 'Sandy Sports'),
  ('sandy-sand-trap-chip-a-thon', 'sandy-sessions', 'sandy-sports-training', 'Sandy Sports'),
  ('sandy-survey-to-sessions', 'sandy-sessions', 'sandy-sports-training', 'Sandy Sports')
ON CONFLICT (id) DO NOTHING;

INSERT INTO learning_course_versions (course_id, revision, state, title, description, lessons_json, practical) VALUES
  ('sandy-founding-court-days', 1, 'draft', 'Run a Sandy Sports founding court day',
   'Turn a court-day proposal into a roster, a checked calendar entry and a clear handover for the next crew.',
   json('[
     {
       "title": "Check the date and authority",
       "body": "Open the Sandy Sports calendar and compare two possible dates. Check the proposed site with the person responsible for its use. Record who decides, who confirms permissions and equipment, and when weather or staff gaps would trigger a change. The example court days and draft posts in the Webmaster planning area are rehearsal material. Keep your own example clearly labelled as a draft.\n\nOpen the Sandy Sports calendar | https://sandy-sports-club.auraofintelligence.workers.dev/calendar.html\nSee who acts during the proposal stage | https://sandy-sports-club.auraofintelligence.workers.dev/how-it-works.html",
       "captureNotes": "Use a fictional calendar entry and a sanitised Webmaster view if authorised. Show where the approved date and the draft date are distinguished. Staff reference: https://sandy-sports-club.auraofintelligence.workers.dev/founder-fundraising.html",
       "questions": [{
         "id":"date-confirmation","type":"single_choice","mode":"practice","prompt":"A sample post shows Saturday at Cylinder Beach. The site and crew are still awaiting confirmation. What goes into your event record?",
         "choices":[{"id":"a","text":"A confirmed date because a post exists."},{"id":"b","text":"A provisional date with the checks, decision owner and deadline."},{"id":"c","text":"A public reminder with the venue marked as likely."}],"correct_choice_id":"b","explanation":"The planning examples give you a starting point. The date can be advertised once the relevant checks and decision are recorded.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/calendar.html"]
       }]
     },
     {
       "title": "Set up the courts and welcome people",
       "body": "Sketch where the two courts, waiting area and stall would go. Name the people covering setup, first-timer welcome, games and the stall. Use the beginner volleyball guide to brief the welcome lead on short, flexible games. Agree where to get water, who makes a pause or cancellation call, and how the crew will tell people. Rehearse who takes over when one volunteer leaves early.\n\nOpen the beginner volleyball guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-mixed-beach-volleyball.html\nOpen the space planner | https://sandy-sports-club.auraofintelligence.workers.dev/space-planner.html",
       "captureNotes": "Show a fictional layout and a one-page crew brief. Walk through a queue change with names invented for the demo.",
       "questions": [{
         "id":"crew-handover","type":"single_choice","mode":"practice","prompt":"One volunteer leaves early and both courts are busy. What should the court lead do first?",
         "choices":[{"id":"a","text":"Switch to the agreed layout and hand over the uncovered duty to its named backup."},{"id":"b","text":"Tell the next people in the queue to run their own court."},{"id":"c","text":"Leave the stall open without anyone assigned to it."}],"correct_choice_id":"a","explanation":"The crew brief gives the lead an agreed way to change the plan and keep duties identifiable.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sport-mixed-beach-volleyball.html"]
       }]
     },
     {
       "title": "Prepare outreach and close out the day",
       "body": "Prepare a short approved calendar message and one version for a ferry notice, shop poster or volunteer call. Check the audience, posting permission, accessibility and who updates the notice if the plan changes. Keep the invitation to play distinct from any optional contribution. Before inviting prize donations or advertising a prize wheel, ask the operator to approve the offer and how prizes and money will be recorded. Close out the day with attendance totals, the kit check, contributions and donated prizes in their respective records, and the next actions.\n\nOpen Sandy Sports sponsorship information | https://sandy-sports-club.auraofintelligence.workers.dev/sponsors.html",
       "captureNotes": "Record an example post and a handover with fictional figures. Cover personal details and use dummy donor names.",
       "questions": [{
         "id":"recording-support","type":"single_choice","mode":"practice","prompt":"A shop offers a donated voucher and a visitor gives cash. How do you hand that over?",
         "choices":[{"id":"a","text":"Add the face value of the voucher to the cash received."},{"id":"b","text":"Record the cash and leave the voucher at the stall for next time."},{"id":"c","text":"Record the voucher in the prize list and the contribution in the money record, with an owner for both."}],"correct_choice_id":"c","explanation":"The next crew needs to identify prize stock and reconcile the funds from their own records.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sponsors.html"]
       }]
     }
   ]'),
   'Use a fictional court day to produce a one-page run sheet, one dated poster or volunteer call, and a close-out checklist. Include the approval owner, the two-court layout, a first-timer welcome, a backup roster, a pause decision, and how optional contributions and donated prizes are recorded. The assessor should be able to run the session and explain what is still awaiting approval.'),

  ('sandy-beginner-sand-sessions', 1, 'draft', 'Lead a beginner sand sport session',
   'Use the Sandy Sports have-a-go guides to match games, equipment, rotations and explanations to first-timers.',
   json('[
     {
       "title": "Pick a first game people can start",
       "body": "Open the sport catalogue and start with a sport’s Have a go section. Match the activity to the surface, space, equipment and people who turn up. For a first beach volleyball session, use an easy start, short rounds and a flexible rotation. Demonstrate one thing at a time and give everyone a turn before moving into scoring. Keep the official rules available for people who ask about the next level.\n\nBrowse Sandy Sports | https://sandy-sports-club.auraofintelligence.workers.dev/sports.html\nOpen the mixed beach volleyball guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-mixed-beach-volleyball.html",
       "captureNotes": "Show the beginner version above the official rules. Demonstrate a simple start and a turn rotation with adult volunteers.",
       "questions": [{
         "id":"first-rotation","type":"single_choice","mode":"practice","prompt":"Your first group includes two experienced players and six beginners. How would you start?",
         "choices":[{"id":"a","text":"Start short turns with a simple feed and demonstrate one action the group can try."},{"id":"b","text":"Give the experienced pair the first full set while the others watch."},{"id":"c","text":"Start by explaining the full official rules and competition scoring."}],"correct_choice_id":"a","explanation":"A short demonstration and early turns make the activity accessible while the lead observes what the group needs.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sport-mixed-beach-volleyball.html"]
       }]
     },
     {
       "title": "Keep the three net games distinct",
       "body": "Set out each activity under its own name on the run sheet. Beach tennis uses a higher net, solid paddles and a softer ball played before it bounces. The proposed sand pickleball session uses a low portable net and a perforated ball for paddle control and short rallies. AirBadminton uses badminton racquets and a wind-resistant AirShuttle. Match the gear to the guide and demonstrate a rally for each station you actually run.\n\nBeach tennis guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-beach-tennis-and-net-games.html\nPickleball guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-pickleball.html\nAirBadminton guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-airbadminton.html",
       "captureNotes": "Film separate gear layouts for each game. Show an AirShuttle moving through an actual rally.",
       "questions": [{
         "id":"match-the-gear","type":"single_choice","mode":"practice","prompt":"Which kit matches the proposed pickleball taster on sand?",
         "choices":[{"id":"a","text":"Racquets and a wind-resistant shuttle."},{"id":"b","text":"Solid paddles, a soft ball and a high net."},{"id":"c","text":"Solid paddles, a perforated ball and a low portable net."}],"correct_choice_id":"c","explanation":"Each of the three activities has its own equipment and beginner format.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sport-pickleball.html"]
       }]
     },
     {
       "title": "Adapt the session and pass on what worked",
       "body": "Prepare a smaller version for low attendance and a rotation for a queue. Ask the session lead about age-appropriate supervision, breaks, access needs and gear checks. If wind, heat or surface conditions make your first choice unsuitable, pause and agree on the fallback with the lead before restarting. Ask participants one short question about the session. Hand over the equipment used, the changes made and what the next lead should try.\n\nOpen the Sandy Sports sport planning guide | https://sandy-sports-club.auraofintelligence.workers.dev/member-sports.html",
       "captureNotes": "Rehearse a change of activity and a close-out. Show the handover without participant details.",
       "questions": [{
         "id":"adapt-the-session","type":"single_choice","mode":"practice","prompt":"A crowd arrives and the practice area is too small for the original plan. What should you change?",
         "choices":[{"id":"a","text":"Let everybody begin and adjust the spacing if a problem occurs."},{"id":"b","text":"Check with the lead and switch to a smaller approved drill with a waiting rotation."},{"id":"c","text":"Run two games side by side in the same space."}],"correct_choice_id":"b","explanation":"A smaller, clearly briefed setup gives each person a defined place and a turn.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/member-sports.html"]
       }]
     }
   ]'),
   'Plan two short beginner stations using different Sandy Sports guides. Identify the equipment, first demonstration, fair rotation, supervision and fallback for each. Explain how the two games differ and write a short handover for the next lead. The assessor should be able to recognise the correct gear and run both beginner activities from your brief.'),

  ('sandy-sand-trap-chip-a-thon', 1, 'draft', 'Plan a sand-trap chip-a-thon',
   'Rehearse a target-chipping session on the proposed shared multi-sport sand arena.',
   json('[
     {
       "title": "Use the shared sand arena",
       "body": "Find the chip-a-thon in the Sandy Sports catalogue. The proposal uses the shared multi-sport sand arena with targets, nets and flags set up for the session. Golfers and coaches from North Stradbroke Island Golf Club could be invited to help trial the format. Record the site booking, the arena changeover and who has agreed to help. Start with a fictional site plan showing the session area, waiting area and spectator position.\n\nOpen the Sandy Sports chip-a-thon guide | https://sandy-sports-club.auraofintelligence.workers.dev/sport-sand-trap-chip-a-thon.html\nOpen the space planner | https://sandy-sports-club.auraofintelligence.workers.dev/space-planner.html",
       "captureNotes": "Use a drawing or a marked demonstration area. Show the shared arena setup and the boundary between play and waiting.",
       "questions": [{
         "id":"book-the-arena","type":"single_choice","mode":"practice","prompt":"What location should your sample chip-a-thon run sheet describe?",
         "choices":[{"id":"a","text":"A permanent arena at Sandy Sports dedicated to golf."},{"id":"b","text":"The shared Sandy Sports sand arena set up with chipping targets for the session."},{"id":"c","text":"A confirmed new public course at the North Stradbroke Island Golf Club."}],"correct_choice_id":"b","explanation":"The proposal repurposes the shared arena for a session. Venue use and any club involvement need to be agreed.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sport-sand-trap-chip-a-thon.html"]
       }]
     },
     {
       "title": "Brief a first-timer and rotate players",
       "body": "Ask the lead coach to choose suitable clubs, balls, targets and spacing for the people attending. Show the starting place, where people wait and how a turn begins and ends. Explain who can call a pause and when balls can be collected. For the taster, use a simple target exercise with a few attempts per player. Choose a scoring approach the group can understand and trial it with a fictional scorecard.\n\nRead the Have a go and equipment sections | https://sandy-sports-club.auraofintelligence.workers.dev/sport-sand-trap-chip-a-thon.html",
       "captureNotes": "Demonstrate the stop and collection call with a coach or an adult test group and keep the scoring visible.",
       "questions": [{
         "id":"collection-call","type":"single_choice","mode":"practice","prompt":"A player is ready to chip while someone starts walking towards the targets. What should the lead do?",
         "choices":[{"id":"a","text":"Pause play and restart only after the agreed collection and clearance call."},{"id":"b","text":"Ask the player to aim at another target and continue."},{"id":"c","text":"Move the next players to a different target without stopping the session."}],"correct_choice_id":"a","explanation":"The call gives the group a clear way to stop and check the playing area before another turn.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/sport-sand-trap-chip-a-thon.html"]
       }]
     },
     {
       "title": "Invite partners and reset for the next sport",
       "body": "Write a practice invitation that asks a local coach what help they could provide, what equipment they would bring and what ages the session could suit. Use conditional language until they agree. Prepare a participant notice that says what the session is, what gear is supplied and how to ask about access. After the trial, count the kit, take down the temporary targets, record any issue and hand the shared space back for the next activity.\n\nOpen the Sandy Sports calendar | https://sandy-sports-club.auraofintelligence.workers.dev/calendar.html",
       "captureNotes": "Show a mock partner invite and an end-of-session equipment count. Avoid real email addresses.",
       "questions": [{
         "id":"partner-invitation","type":"single_choice","mode":"practice","prompt":"You have drafted an invitation to a golf coach and are waiting for an answer. What should the public event copy say?",
         "choices":[{"id":"a","text":"Coaching is confirmed because an invitation was sent."},{"id":"b","text":"The golf club will provide staff and gear."},{"id":"c","text":"Describe the proposed taster and only name helpers and equipment once agreed."}],"correct_choice_id":"c","explanation":"The trial plan can move forward while the notice reflects the real status of commitments.","source_refs":["https://sandy-sports-club.auraofintelligence.workers.dev/calendar.html"]
       }]
     }
   ]'),
   'Draw a fictional shared-arena layout. Include the waiting area, target stations, lead coach, equipment, collection and pause call, and a short scorecard. Add an invitation to a coach and the changeover checklist. The assessor should be able to follow the player rotation and see what needs confirmation before advertising.'),

  ('sandy-survey-to-sessions', 1, 'draft', 'Turn the Sandy Sports survey into a trial programme',
   'Summarise sports interest and use it to propose a first session, a backup and a follow-up question.',
   json('[
     {
       "title": "See how people say what they want to try",
       "body": "Open the public sports interest survey and compare the choices with the sport guides. Make a small fictional set of responses for practice. Keep beach tennis and pickleball distinct. If someone nominates another sport, note the nomination in its own column and check the wording before grouping similar suggestions. Use the public survey to show people where to contribute their own preferences.\n\nOpen the Sandy Sports survey | https://sandy-sports-club.auraofintelligence.workers.dev/sports.html#survey\nBrowse the sport guides | https://sandy-sports-club.auraofintelligence.workers.dev/sports.html",
       "captureNotes": "Show the public survey without submitting a test response. Use a mock table for the exercise."
     },
     {
       "title": "Summarise interest and choose what fits",
       "body": "Count responses and selections separately whenever people can choose more than one activity. Put the number of responses and the period the tally covers next to your chart. Note groups you have heard little from instead of assuming they prefer the same activities. Compare the leading ideas against a venue, equipment, a suitable lead and a beginner-friendly option. Keep any individual response details in the authorised system.\n\nCheck the sport planning guide | https://sandy-sports-club.auraofintelligence.workers.dev/member-sports.html",
       "captureNotes": "Show a mock tally with overlapping choices and an example of a summary that contains counts only."
     },
     {
       "title": "Write back with one next step",
       "body": "Propose one beginner trial and a fallback. Give a short reason that uses both the survey and what the team could deliver. Note who would check the plan and update the calendar once it is confirmed. Offer one follow-up question for people who could not attend or wanted something else. Revisit the tally and the feedback before planning a second session.\n\nOpen the Sandy Sports calendar | https://sandy-sports-club.auraofintelligence.workers.dev/calendar.html",
       "captureNotes": "Show a fictional invitation and a short follow-up summary. Leave the example calendar entry in draft."
     }
   ]'), '')
ON CONFLICT (course_id, revision) DO NOTHING;
