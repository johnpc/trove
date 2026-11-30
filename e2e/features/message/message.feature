Feature: Reading a message
  As a reader
  I want to open a message and decide once: keep it or archive it
  So that triage never takes more than a tap

  Scenario: Opening a message shows its body
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    Then the message detail shows "fridge" in the body

  Scenario: Marking a message unread hands it back as new
    Given I am signed in
    When I open the message titled "Thanksgiving photos"
    And I mark it unread
    And I go back
    Then the message from "Mom" is unread
    When I open the message titled "Thanksgiving photos"
    And I go back
    Then the message from "Mom" is read

  Scenario: Archiving from the detail screen returns to the inbox with Undo
    Given I am signed in
    When I open the message titled "Your November statement is ready"
    And I archive it from the detail screen
    Then an undo toast says "Archived 1 email"
    And no message titled "Your November statement is ready" is listed
    When I undo
    Then a message titled "Your November statement is ready" is listed
    And after a reload a message titled "Your November statement is ready" is listed
