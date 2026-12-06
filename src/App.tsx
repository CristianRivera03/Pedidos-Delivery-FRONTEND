import { Component } from 'solid-js';
import { AppRoutes } from '@routes/index';
import { initRealtimeBindings } from '@state/realtime-bindings';

initRealtimeBindings();

const App: Component = () => {
  return <AppRoutes />;
};

export default App;
