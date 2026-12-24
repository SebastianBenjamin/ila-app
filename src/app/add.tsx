import { Redirect } from 'expo-router';
import React from 'react';
// moneyapp://add opens Today with the keyboard up.
export default function Add() {
  return <Redirect href={{ pathname: '/', params: { add: String(Date.now()) } }} />;
}
