Feature: Inbox and multiswipe
  As someone drowning in mail
  I want everything I've read to archive itself with one swipe
  So that only what I chose to keep is left

  # Honest e2e: every assertion reads REAL seeded rows from the live backend as
  # the signed-in owner. The sweep scenario leaves the inbox as it found it (Undo).

  Scenario: The inbox lists seeded mail from both mailboxes
    Given I am signed in
    Then a message from "Priya Natarajan" titled "Q1 roadmap review" is listed
    And a message from "Mom" titled "Thanksgiving photos" is listed
    And a message from "Northwind Outfitters" titled "Last chance" is listed

  Scenario: Mail from someone I have emailed is kept by default
    Given I am signed in
    Then the message from "Priya Natarajan" is kept because I have emailed them

  Scenario: One swipe archives everything I have read, and Undo brings it back
    Given I am signed in
    Then the inbox lists 14 messages
    And the sweep handle counts at least 1 read message
    When I swipe the sweep handle across its track
    Then an undo toast says "Archived"
    And no read-and-unkept rows remain
    And a message from "Priya Natarajan" titled "Q1 roadmap review" is listed
    When I undo
    Then the inbox lists 14 messages
    And the messages it archived come back unseen
    And after a reload the inbox lists 14 messages

  Scenario: Keeping a message is one tap, and so is letting it go again
    Given I am signed in
    When I tap keep on the message from "Northwind Outfitters"
    Then the message from "Northwind Outfitters" shows the kept badge
    And the row of the message from "Northwind Outfitters" is closed
    When I tap keep on the message from "Northwind Outfitters"
    Then the message from "Northwind Outfitters" shows no kept badge

  Scenario: A full swipe right keeps a message with no tap, and the row closes kept
    Given I am signed in
    When I swipe the message from "Northwind Outfitters" all the way right
    Then the message from "Northwind Outfitters" shows the kept badge
    And the row of the message from "Northwind Outfitters" is closed

  Scenario: A full swipe left archives a message with no tap
    Given I am signed in
    Then the inbox lists 14 messages
    When I swipe the message from "Jira" all the way left
    Then an undo toast says "Archived"
    And the inbox lists 13 messages
    And the undo toast goes away on its own

  Scenario: Archived mail is findable, and Restore brings one message back
    Given I am signed in
    When I archive the message from "Jira" by swiping it left
    Then an undo toast says "Archived"
    When I open the Archive view
    Then a message from "Jira" titled "Sync worker" is listed
    When I restore the message from "Jira"
    Then no message from "Jira" is listed
    When I go back to the inbox
    Then a message from "Jira" titled "Sync worker" is listed

  Scenario: Searching narrows the list to what mentions the words
    Given I am signed in
    When I search for "Mom"
    Then the inbox lists 1 messages
    And a message from "Mom" titled "Thanksgiving photos" is listed
    When I search for "nothing-like-this"
    Then the inbox shows "Nothing matches"
    When I clear the search
    Then the inbox lists 14 messages

  Scenario: The inbox can be narrowed to one mailbox
    Given I am signed in
    When I pick the "Work" mailbox chip
    Then every listed message belongs to the "Work" mailbox
    When I pick the "All" mailbox chip
    Then the inbox lists 14 messages

  Scenario: Several messages can be chosen at once and archived together
    Given I am signed in
    When I start choosing messages
    Then nothing can be done to a message yet
    When I choose the message from "Jira"
    And I choose the message from "Northwind Outfitters"
    Then the list says "2 selected"
    When I archive the chosen messages
    Then no message from "Jira" is listed
    And no message from "Northwind Outfitters" is listed
    And an undo toast says "Archived 2 messages"
    When I undo
    Then a message from "Jira" titled "[ACME-2291] Sync worker retries exhausted — reopened" is listed

  Scenario: Going offline is said in place, and the list stays
    Given I am signed in
    When the network goes away
    Then the list says it is offline
    And the inbox lists 14 messages
    When the network comes back
    Then the list no longer says it is offline

  Scenario: The left swipe also marks a message unread
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    And I go back to the inbox
    Then the message from "Mom" is read
    When I mark the message from "Mom" unread by swiping it left
    Then the message from "Mom" is unread
    And the row of the message from "Mom" is closed

  Scenario: The foot of the list says how much mail there is and when it arrived
    Given I am signed in
    Then the list foot says "14 messages"
    And the list foot says when the mail last arrived

  Scenario: A mailbox's folders fold away, and stay folded after a relaunch
    Given I am signed in
    When I open the Mailboxes screen
    Then the "Personal" folders are listed
    When I fold the "Personal" folders away
    Then the "Personal" folders are hidden, and it says "3 folders"
    And the "Work" folders are listed
    When I reload the app
    And I open the Mailboxes screen
    Then the "Personal" folders are hidden, and it says "3 folders"
    When I unfold the "Personal" folders
    Then the "Personal" folders are listed

  @desktop
  Scenario: A wide screen can check for mail from the header (the server is asked, then the list read)
    Given I am signed in
    When I check for mail
    Then the inbox lists 14 messages

  Scenario: Searching the inbox finds what the sweep took, and says it is in the Archive
    Given I am signed in
    When I archive the message from "Jira" by swiping it left
    And I search for "ACME-2291"
    # The mail server's search reaches the Archive: the row comes back into the
    # list it was swept from, wearing where it lives, with Restore on its swipe.
    Then a message from "Jira" titled "[ACME-2291] Sync worker retries exhausted — reopened" is listed
    And the row titled "[ACME-2291] Sync worker retries exhausted — reopened" is tagged "Archive"
    When I restore the message from "Jira"
    And I clear the search
    Then the inbox lists 14 messages

  Scenario: A failed load offers a retry instead of a blank inbox
    Given I am signed in
    And a visitor opens the inbox with a failing network
    Then the inbox shows a retry, not a blank list

  Scenario: The search field can be cancelled, and the rows come back
    Given I am signed in
    When I search for "Mom"
    Then the inbox lists 1 messages
    # The field takes the rows' room on a phone, so there has to be a way to
    # give them back; the x only clears the words.
    When I cancel the search
    Then the inbox lists 14 messages
    And the search field is gone

  Scenario: A relaunch opens where I left off, and All Inboxes still goes to the list
    Given I am signed in
    When I open the Mailboxes screen
    And I open All Inboxes
    Then the inbox lists 14 messages
    # The native shell dropped the navigation that used to resume a launch: the
    # URL said the inbox, Mailboxes stayed on screen, and this tap did nothing.
    When I relaunch the app
    Then the inbox lists 14 messages
    # Apple Mail always has Mailboxes under a mailbox: the edge swipe goes back to it.
    And Mailboxes is beneath the list
    When I go back to Mailboxes
    And I open All Inboxes
    Then the inbox lists 14 messages

  Scenario: A filter on a phone says so under the header, with the way back
    Given I am signed in
    When I filter the list to "Kept"
    Then the list says it is showing kept only
    And every listed message is kept
    When I show all again
    Then the inbox lists 14 messages

  Scenario: Every row offers Keep and Archive to a screen reader, not only to a swipe
    Given I am signed in
    When I open the Mailboxes screen
    And I open All Inboxes
    # A swipe is not something VoiceOver can do: the row's own buttons stay in
    # the accessibility tree on a phone even though they are not painted.
    Then every row offers Keep and Archive to a screen reader
