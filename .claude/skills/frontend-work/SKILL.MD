---

name: frontend-work
description: ruleset when working with frontend
---

1. make no changes to backend

### New Page

new pages lives in /pages folder, a related path is defined in "routes.tsx" file
Page component should contain close to zero logic, it should only load proper components, where all the logic, api communication, state management goes.
When adding a new component stick to a dummy component - smart container rule. I want components that are responsible for logic handling not care about display details. Top level components should pass as data as props to child components, where display logic should be placed.
I want also dummy components not to communicate with api, it should be via events propagating to the conatiners, where api communication happens.
When you analyse code added and see a bit of code that could be a component (f.ex. user avatar and user name always go toghether) - do the refactor. 

Test for a component should only test what is in the component: its state, api calls, props, functions. Child components should be mocked. Don't add test in parent component for child components logic or display.
Use data-test-id to retrive proper element in the dom if needed (not text nor label).
Before you added a test case, make sure behavior is not tested elsewhere.
test should not have too many expecttions, like 2-3 per test case.
