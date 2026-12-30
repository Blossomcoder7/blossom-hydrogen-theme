import { gql } from "@shopify/hydrogen";
import { data } from "react-router";

import { storefrontClientContext } from "~/lib/storefront";

import type { Route } from "./+types/newsletter";

const SUBSCRIBE_MUTATION = gql(`
  mutation NewsletterSubscribe($input: CustomerCreateInput!) {
    customerCreate(input: $input) {
      customer {
        id
      }
      customerUserErrors {
        code
      }
    }
  }
`);

const FAILED = "Something went wrong. Please try again.";

/** Adds the email to the store's customers with email marketing turned on. */
export async function action({ context, request }: Route.ActionArgs) {
  const email = String((await request.formData()).get("email") ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return data({ ok: false, message: "Enter a valid email address." }, { status: 400 });
  }

  const result = await context.get(storefrontClientContext).graphql(SUBSCRIBE_MUTATION, {
    // Shopify requires a password. Nobody knows this one, and customers sign in with a code.
    variables: { input: { email, password: crypto.randomUUID(), acceptsMarketing: true } },
  });
  const created = result.data?.customerCreate;
  if (created?.customer) return { ok: true, message: "Thank you! You’re on the list." };

  const codes = created?.customerUserErrors.map(({ code }) => code) ?? [];
  if (codes.includes("TAKEN")) {
    return { ok: false, message: "This email is already registered with us." };
  }
  if (codes.includes("INVALID")) {
    return data({ ok: false, message: "Enter a valid email address." }, { status: 400 });
  }
  console.error("Newsletter signup failed:", codes, result.errors);
  return data({ ok: false, message: FAILED }, { status: 502 });
}
