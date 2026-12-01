Feature: You — appearance, mailboxes, account
  As a signed-in user
  I want to see my connected mailboxes, pick a theme, and sign out
  So that the app is mine

  Scenario: Settings show my account and seeded mailboxes
    Given I am signed in
    When I open the You tab
    Then my account email is shown
    And the mailboxes "Personal" and "Work" are listed

  Scenario: Appearance can be forced dark or left to the system
    Given I am signed in
    When I open the You tab
    And I choose the "Dark" appearance
    Then the page renders in dark mode
    When I choose the "System" appearance
    Then the page follows the system appearance

  Scenario: A mailbox can archive everything older than a date, and the Archive gives it back
    Given I am signed in
    When I open the You tab
    And I open the mailbox "Personal"
    And I choose the clean-up preset "Date" with the date "2026-12-25"
    Then the clean-up offers to archive 6 messages
    When I confirm the clean-up
    Then the clean-up reports 6 archived
    When I open the inbox from the tab bar
    Then the inbox lists 8 messages
    When I open the Archive view
    And I restore every archived message
    And I go back to the inbox
    Then the inbox lists 14 messages

  Scenario: Signing out returns to the welcome screen
    Given I am signed in
    When I open the You tab
    And I sign out
    Then they land on the welcome screen

  Scenario: A mailbox can be removed, and its mail goes with it
    Given I am signed in
    When I open the You tab
    And I open the mailbox "Work"
    And I remove the mailbox
    Then a toast says "Removed john@acme-widgets.demo."
    And the mailbox "Work" is no longer listed
    When I open the inbox from the tab bar
    Then the inbox lists 8 messages

  Scenario: Deleting the account takes everything with it
    Given I am signed in
    When I open the You tab
    And I delete my account
    Then they land on the welcome screen
    When I am signed in
    Then the inbox shows "Inbox clear"
    When I open the You tab
    Then no mailboxes are listed
