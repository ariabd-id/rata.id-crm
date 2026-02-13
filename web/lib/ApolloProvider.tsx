'use client';

import React from 'react';
import { ApolloProvider } from '@apollo/client/react';
import { makeApolloClient } from './apollo';

export default function ApolloProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const client = React.useMemo(() => makeApolloClient(), []);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
