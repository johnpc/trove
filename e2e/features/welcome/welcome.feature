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

  # The real first-visit path, end to end. Every hop here once silently stopped
  # navigating because two components raced to redirect after sign-in.
  Scenario: A first visit flows from welcome to sign-in to reading mail and back
    Given a visitor opens the app at the root
    Then they land on the welcome screen
    When I sign in from the welcome screen
    And I open the message titled "Thanksgiving photos"
    Then the message detail shows "fridge" in the body
    When I go back
    Then I am on the inbox
    When I open the Trove tab
    Then only kept messages are listed, including one from "Mom"
    When I open the You tab
    And I sign out
    Then they land on the welcome screen
