#include "ShrubberyCreationForm.hpp"

ShrubberyCreationForm::ShrubberyCreationForm(const std::string& target) : 
    AForm("Shrubbery Creation", 145, 137), _target(target) {}

void ShrubberyCreationForm::execute(const Bureaucrat& executor) const {
    if (!isSigned()) throw AForm::FormNotSignedException();
    if (executor.getGrade() > getExecGrade()) throw AForm::GradeTooLowException();
    
    std::ofstream file((_target + "_shrubbery").c_str());
    file << "       _-_\n"
            "    /~~   ~~\\\n"
            " /~~         ~~\\\n"
            "{               }\n"
            " \\  _-     -_  /\n"
            "   ~  \\\\ //  ~\n"
            "_- -   | | _- _\n"
            "  _ -  | |   -_\n"
            "      // \\\\\n";
    file.close();
}

