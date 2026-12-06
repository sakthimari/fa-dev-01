import AppProvidersWrapper from "./components/wrappers/AppProvidersWrapper"
import configureFakeBackend from "./helpers/fake-backend"
import AppRouter from "./routes/router"
import { Amplify } from 'aws-amplify';
import outputs from '../amplify_outputs.json';

// Configure Amplify BEFORE any components are rendered
Amplify.configure(outputs);

import '@/assets/scss/style.scss'

// Import avatar test utils for development testing
if (process.env.NODE_ENV === 'development') {
  import('./utils/avatarTestUtils');
}

configureFakeBackend()

function App() {
  return (
    <AppProvidersWrapper>
      <AppRouter />
    </AppProvidersWrapper>
  )
}

export default App
