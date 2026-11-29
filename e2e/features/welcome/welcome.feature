Feature: Welcome and dead ends
  As a visitor who is not signed in
  I want a clear front door and no blank screens
  So that I always know where I am

  Scenario: The root lands signed-out visitors on the welcome screen
    Given a visitor opens the app at the root
    Then they land on the welcome screen

  Scenario: A nonexistent route shows the 404 screen
    When the visitor opens an unknown URL
    Then the not-found screen offers a way back to the inbox
