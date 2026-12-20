import { Box, Button, Input } from "@chakra-ui/react";
import { useState } from "react";

const PasswordInput = (props) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Box position="relative" width="full">
      <Input {...props} type={isVisible ? "text" : "password"} paddingEnd="3rem" />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        position="absolute"
        right="2"
        top="50%"
        transform="translateY(-50%)"
        aria-label={isVisible ? "Hide password" : "Show password"}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((visible) => !visible)}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.25 12s3.5-6 9.75-6 9.75 6 9.75 6-3.5 6-9.75 6-9.75-6-9.75-6Z" />
          <circle cx="12" cy="12" r="2.75" />
          {isVisible && <path d="m3 3 18 18" />}
        </svg>
      </Button>
    </Box>
  );
};

export default PasswordInput;
