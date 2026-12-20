import {
  Alert,
  Button,
  Checkbox,
  Field,
  Input,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../../utils/apiError";
import { useLoginMutation } from "../../../features/auth/authHooks";
import PasswordInput from "./PasswordInput";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const loginMutation = useLoginMutation();
  const navigate = useNavigate();
  const errorMessage = loginMutation.error
    ? getApiErrorMessage(loginMutation.error, {
        unauthorizedMessage: "Invalid email or password.",
      })
    : "";

  const handleSubmit = (event) => {
    event.preventDefault();

    loginMutation.mutate(
      {
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      },
      { onSuccess: () => navigate("/chats", { replace: true }) },
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack align="stretch" gap={5}>
        <Field.Root required gap={2}>
          <Field.Label
            htmlFor="login-email"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Email <Field.RequiredIndicator />
          </Field.Label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            size="lg"
            bg="gray.50"
            borderColor="gray.200"
            borderRadius="xl"
            _hover={{ borderColor: "purple.300" }}
            _focusVisible={{ borderColor: "purple.500" }}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field.Root>

        <Field.Root required gap={2}>
          <Field.Label
            htmlFor="login-password"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Password <Field.RequiredIndicator />
          </Field.Label>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            size="lg"
            bg="gray.50"
            borderColor="gray.200"
            borderRadius="xl"
            _hover={{ borderColor: "purple.300" }}
            _focusVisible={{ borderColor: "purple.500" }}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field.Root>

        <Checkbox.Root
          checked={rememberMe}
          onCheckedChange={(details) => setRememberMe(details.checked === true)}
          colorPalette="purple"
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control />
          <Checkbox.Label>Remember me</Checkbox.Label>
        </Checkbox.Root>

        {errorMessage && (
          <Alert.Root status="error" role="alert">
            <Alert.Indicator />
            <Alert.Description>{errorMessage}</Alert.Description>
          </Alert.Root>
        )}

        <Button
          type="submit"
          disabled={loginMutation.isPending}
          colorPalette="purple"
          width="full"
          size="lg"
          borderRadius="xl"
          boxShadow="md"
          _hover={{ transform: "translateY(-1px)", boxShadow: "lg" }}
          transition="all 0.2s"
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in"}
        </Button>
      </VStack>
    </form>
  );
};

export default Login;
