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
    And the sweep handle counts at least 1 read email
    When I swipe the sweep handle across its track
    Then an undo toast says "Archived"
    And no read-and-unkept rows remain
    And a message from "Priya Natarajan" titled "Q1 roadmap review" is listed
    When I undo
    Then the inbox lists 14 messages
    And the sweep handle has nothing to archive
    And after a reload the inbox lists 14 messages

  Scenario: Keeping a message is one tap, and the Trove tab shows what I kept
    Given I am signed in
    When I tap keep on the message from "Northwind Outfitters"
    Then the message from "Northwind Outfitters" shows the kept badge
    When I open the Trove tab
    Then only kept messages are listed, including one from "Northwind Outfitters"
    When I tap keep on the message from "Northwind Outfitters"
    Then the message from "Northwind Outfitters" shows no kept badge

  Scenario: A failed load offers a retry instead of a blank inbox
    Given I am signed in
    And a visitor opens the inbox with a failing network
    Then the inbox shows a retry, not a blank list
