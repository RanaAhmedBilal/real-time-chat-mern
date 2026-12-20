import {
  Alert,
  Button,
  Field,
  Image,
  Input,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiErrorMessage } from "../../../utils/apiError";
import { useRegisterMutation } from "../../../features/auth/authHooks";
import PasswordInput from "./PasswordInput";

const MAX_PICTURE_BYTES = 2 * 1024 * 1024;
const ACCEPTED_PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const Signup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [picture, setPicture] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [isReadingPicture, setIsReadingPicture] = useState(false);
  const [formError, setFormError] = useState("");
  const registerMutation = useRegisterMutation();
  const navigate = useNavigate();
  const errorMessage =
    formError ||
    (registerMutation.error ? getApiErrorMessage(registerMutation.error) : "");

  const handlePictureChange = (event) => {
    const file = event.target.files?.[0];
    setPicture("");
    setPictureError("");

    if (!file) return;

    if (!ACCEPTED_PICTURE_TYPES.includes(file.type)) {
      setPictureError("Choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PICTURE_BYTES) {
      setPictureError("Choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    setIsReadingPicture(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPictureError("The selected image could not be read.");
      } else {
        setPicture(reader.result);
      }
      setIsReadingPicture(false);
    };
    reader.onerror = () => {
      setPictureError("The selected image could not be read.");
      setIsReadingPicture(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (registerMutation.isPending || isReadingPicture) return;

    setFormError("");
    if (pictureError) {
      setFormError(pictureError);
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    registerMutation.mutate(
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        ...(picture ? { pic: picture } : {}),
      },
      { onSuccess: () => navigate("/chats", { replace: true }) },
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack align="stretch" gap={4}>
        <Field.Root required gap={2}>
          <Field.Label
            htmlFor="signup-name"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Name <Field.RequiredIndicator />
          </Field.Label>
          <Input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            size="lg"
            bg="gray.50"
            borderColor="gray.200"
            borderRadius="xl"
            _hover={{ borderColor: "purple.300" }}
            _focusVisible={{ borderColor: "purple.500" }}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </Field.Root>

        <Field.Root required gap={2}>
          <Field.Label
            htmlFor="signup-email"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Email <Field.RequiredIndicator />
          </Field.Label>
          <Input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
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
            htmlFor="signup-password"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Password <Field.RequiredIndicator />
          </Field.Label>
          <PasswordInput
            id="signup-password"
            name="password"
            autoComplete="new-password"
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

        <Field.Root required gap={2}>
          <Field.Label
            htmlFor="signup-confirm-password"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Confirm password <Field.RequiredIndicator />
          </Field.Label>
          <PasswordInput
            id="signup-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            size="lg"
            bg="gray.50"
            borderColor="gray.200"
            borderRadius="xl"
            _hover={{ borderColor: "purple.300" }}
            _focusVisible={{ borderColor: "purple.500" }}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </Field.Root>

        <Field.Root invalid={Boolean(pictureError)} gap={2}>
          <Field.Label
            htmlFor="signup-picture"
            color="gray.700"
            fontSize="sm"
            fontWeight="semibold"
          >
            Profile picture
          </Field.Label>
          <Input
            id="signup-picture"
            name="pic"
            type="file"
            bg="gray.50"
            borderColor="gray.200"
            borderRadius="xl"
            _hover={{ borderColor: "purple.300" }}
            accept={ACCEPTED_PICTURE_TYPES.join(",")}
            onChange={handlePictureChange}
            aria-describedby="signup-picture-help"
          />
          <Field.HelperText id="signup-picture-help">
            Optional. JPEG, PNG, or WebP, up to 2 MB.
          </Field.HelperText>
          {pictureError && <Field.ErrorText>{pictureError}</Field.ErrorText>}
          {isReadingPicture && <Field.HelperText>Reading image...</Field.HelperText>}
          {picture && (
            <Image
              src={picture}
              alt="Profile picture preview"
              boxSize="72px"
              borderRadius="full"
              objectFit="cover"
            />
          )}
        </Field.Root>

        {errorMessage && (
          <Alert.Root status="error" role="alert">
            <Alert.Indicator />
            <Alert.Description>{errorMessage}</Alert.Description>
          </Alert.Root>
        )}

        <Button
          type="submit"
          disabled={registerMutation.isPending || isReadingPicture}
          colorPalette="purple"
          width="full"
          size="lg"
          borderRadius="xl"
          boxShadow="md"
          _hover={{ transform: "translateY(-1px)", boxShadow: "lg" }}
          transition="all 0.2s"
        >
          {registerMutation.isPending ? "Creating account..." : "Create account"}
        </Button>
      </VStack>
    </form>
  );
};

export default Signup;
