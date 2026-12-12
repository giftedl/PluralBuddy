"use client";

import { useTRPCClient } from "@/server/client";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "../ui/field";
import Link from "next/link";
import { Input } from "../ui/input";
import { ArrowUpRight, BoxesLinked, Tags, UserGroup } from "lucide-react";
import { Button } from "../ui/shadcn-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

const formSchema = z.object({
  alterPlaceholder: z.url().or(z.literal("")),
  tagPlaceholder: z.url().or(z.literal("")),
  systemPlaceholder: z.url().or(z.literal("")),
});

const makeUndefined = (str: string) => str === "" ? undefined : str;

export function OpenInOAuth({
  integrationId,
  existing,
}: {
  integrationId: string;
  existing: {
    openWithAlterReplacement: string | undefined;
    openWithTagReplacement: string | undefined;
    openWithSystemReplacement: string | undefined;
  };
}) {
  const integrationFieldURL =
    "/docs/pluralbuddy/api/v1/users/user/fields/alters/id/get?s-highlight=fields&path=response%00%23%2Fcomponents%2Fschemas%2FPAlter#response.200.applicationjson.response";
  const trpcClient = useTRPCClient();
  const submitMutation = useMutation({
    mutationFn: async (ctx: {
      alterPlaceholder: string | undefined;
      tagPlaceholder: string | undefined;
      systemPlaceholder: string | undefined;
    }) =>
      trpcClient.developers.updateApplicationMetadata.mutate({
        data: {
          openWithAlterReplacement: makeUndefined(ctx.alterPlaceholder ?? ""),
          openWithTagReplacement: makeUndefined(ctx.tagPlaceholder ?? ""),
          openWithSystemReplacement: makeUndefined(ctx.systemPlaceholder ?? ""),
        },
        id: integrationId,
      }),
  });
  const form = useForm({
    validators: {
      onSubmit: formSchema,
    },
    defaultValues: {
      alterPlaceholder: existing.openWithAlterReplacement ?? "",
      tagPlaceholder: existing.openWithTagReplacement ?? "",
      systemPlaceholder: existing.openWithSystemReplacement ?? "",
    },
    onSubmit: async ({ value }) => {
      toast.promise(async () => submitMutation.mutateAsync(value), {
        success: "Successfully changed placeholders.",
        loading: "Loading...",
        error: "Something went wrong while changing that.",
      });
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="w-full"
    >
      <Card className="w-full pb-12">
        <CardHeader>
          <CardTitle>Open With Menu Item</CardTitle>
          <CardDescription>
            PluralBuddy applications can add a link to every alter or tag that links it back to its
            home on your application. Add placeholders below to enable this.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs className="border p-4 pt-3 rounded-3xl flex w-full" defaultValue="system">
            <TabsList className="w-full mb-2 max-w-70 mx-auto">
              <TabsTrigger value="system">
                <BoxesLinked /> System
              </TabsTrigger>
              <TabsTrigger value="alters">
                <UserGroup /> Alters
              </TabsTrigger>
              <TabsTrigger value="tags" >
                <Tags /> Tags
              </TabsTrigger>
            </TabsList>

            <TabsContent value="system">
              <form.Field
                name="systemPlaceholder"
                children={(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>System Placeholder</FieldLabel>
                      <FieldDescription>
                        Use a URL linking back to your application, where:
                        <ul className="list-disc ml-4">
                          <li>
                            <code>%i</code> is the systems Discord ID
                          </li>
                        </ul>
                      </FieldDescription>
                      <Input
                        maxLength={40}
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        aria-invalid={isInvalid}
                        placeholder="https://frontbuddy.app/dashboard/system/%i"
                        autoComplete="off"
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  );
                }}
              />
            </TabsContent>
            <TabsContent value="alters">
              <form.Field
                name="alterPlaceholder"
                children={(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Member Placeholder</FieldLabel>
                      <FieldDescription>
                        Use a URL linking back to your application, where:
                        <ul className="list-disc ml-4">
                          <li>
                            <code>%s</code> is the alters{" "}
                            <Link
                              href={integrationFieldURL}
                              className="text-primary hover:underline"
                            >
                              integration field
                            </Link>
                          </li>
                          <li>
                            <code>%e</code> is the alters PluralBuddy ID
                          </li>
                          <li>
                            <code>%i</code> is the systems Discord ID
                          </li>
                        </ul>
                      </FieldDescription>
                      <Input
                        maxLength={40}
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        aria-invalid={isInvalid}
                        placeholder="https://frontbuddy.app/dashboard/alter/%s"
                        autoComplete="off"
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  );
                }}
              />
            </TabsContent>
            <TabsContent value="tags">
              <form.Field
                name="tagPlaceholder"
                children={(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Tag Placeholder</FieldLabel>
                      <FieldDescription>
                        Use a URL linking back to your application, where:
                        <ul className="list-disc ml-4">
                          <li>
                            <code>%s</code> is the tags{" "}
                            <Link
                              href={integrationFieldURL}
                              className="text-primary hover:underline"
                            >
                              integration field
                            </Link>
                          </li>
                          <li>
                            <code>%e</code> is the tags PluralBuddy ID
                          </li>
                          <li>
                            <code>%i</code> is the systems Discord ID
                          </li>
                        </ul>
                      </FieldDescription>
                      <Input
                        maxLength={40}
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        aria-invalid={isInvalid}
                        placeholder="https://frontbuddy.app/dashboard/tag/%s"
                        autoComplete="off"
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  );
                }}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex items-center justify-between">
            <span></span>
          <Button>Submit</Button>
        </CardFooter>
      </Card>
    </form>
  );
}
