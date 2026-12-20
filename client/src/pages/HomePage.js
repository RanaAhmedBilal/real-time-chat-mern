import {
  Box,
  Container,
  Heading,
  Image,
  Tabs,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import "./HomePage.css";
import Login from "../components/ui/Authentication/Login";
import Signup from "../components/ui/Authentication/Signup";

const MotionBox = motion.create(Box);

const HomePage = () => {
  const [activeTab, setActiveTab] = useState("login");
  const prefersReducedMotion = useReducedMotion();

  return (
    <main className="home-page">
      <Container maxW="md" centerContent>
         {/* <Box
        d="flex"
        justifyContent="center"
        p={4}
        m="40px 0 15px 0"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="transparent"
        maxW="xs"
      >
        <img
          className="home-page__logo"
          src={`${process.env.PUBLIC_URL}/talkative-logo.svg`}
          alt="Talkative"
        />
      </Box> */}
        <MotionBox
          layout
          transition={{
            layout: {
              duration: prefersReducedMotion ? 0 : 0.28,
              ease: "easeInOut",
            },
          }}
          bg="rgba(255, 255, 255, 0.97)"
          w="100%"
          p={{ base: 5, sm: 7 }}
          borderRadius="2xl"
          color="black"
          borderWidth="1px"
          borderColor="whiteAlpha.500"
          boxShadow="0 24px 70px rgba(8, 5, 29, 0.4)"
          backdropFilter="blur(12px)"
        >
          <VStack gap={2} mb={6} textAlign="center">
            <Image
              src={`${process.env.PUBLIC_URL}/favicon.svg`}
              alt=""
              boxSize="12"
              mb={1}
            />
            <Heading size="xl" letterSpacing="tight">
              {activeTab === "login" ? "Welcome back" : "Join Talkative"}
            </Heading>
            <Text color="gray.600" fontSize="sm">
              {activeTab === "login"
                ? "Sign in to continue to your chats."
                : "Create an account to start conversations."}
            </Text>
          </VStack>
          <Tabs.Root
            value={activeTab}
            onValueChange={(details) => setActiveTab(details.value)}
            variant="soft-rounded"
            css={{
              "--tabs-indicator-bg": "#6942F5",
              "--tabs-indicator-shadow": "shadows.md",
              "--tabs-trigger-radius": "radii.full",
              "& [data-selected]": {
                color: "white",
              },
            }}
          >
            <Tabs.List
              w="100%"
              justifyContent="center"
              bg="purple.50"
              p="1"
              borderRadius="xl"
              gap="1"
            >
              <Tabs.Trigger width="50%" justifyContent="center" value="login">
                LOGIN
              </Tabs.Trigger>
              <Tabs.Trigger width="50%" justifyContent="center" value="signup">
                SIGNUP
              </Tabs.Trigger>
              <Tabs.Indicator />
            </Tabs.List>
          </Tabs.Root>
          <Box pt={4}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? undefined : { opacity: 0, y: -4 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.18,
                  ease: "easeOut",
                }}
              >
                {activeTab === "login" ? <Login /> : <Signup />}
              </motion.div>
            </AnimatePresence>
          </Box>
        </MotionBox>
      </Container>
    </main>
  );
};

export default HomePage;
