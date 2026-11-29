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

  Scenario: Signing out returns to the welcome screen
    Given I am signed in
    When I open the You tab
    And I sign out
    Then they land on the welcome screen
